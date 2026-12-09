import { get } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { requireAdminApiAccess } from '@/lib/auth/admin';
import { getPool } from '@/lib/db';
import { getOrder } from '@/lib/queries';
import { logAdminActivity } from '@/lib/activity';
export const dynamic = 'force-dynamic';
type C = { params: Promise<{ id: string }> };
export async function GET(_: Request, { params }: C) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  try {
    const order = await getOrder((await params).id);
    if (!order?.payment_receipt_url || !process.env.BLOB_V2_READ_WRITE_TOKEN)
      return NextResponse.json({ error: 'الإيصال غير متاح.' }, { status: 404 });
    let receiptUrl: URL;
    try {
      receiptUrl = new URL(order.payment_receipt_url);
    } catch {
      return NextResponse.json({ error: 'رابط الإيصال غير صالح.' }, { status: 400 });
    }
    if (
      !process.env.BLOB_V2_STORE_HOST ||
      receiptUrl.protocol !== 'https:' ||
      receiptUrl.hostname !== process.env.BLOB_V2_STORE_HOST ||
      !receiptUrl.pathname.startsWith(`/receipts/${order.order_number}/`)
    )
      return NextResponse.json({ error: 'رابط الإيصال غير صالح.' }, { status: 400 });
    const blob = await get(order.payment_receipt_url, {
      access: 'private',
      token: process.env.BLOB_V2_READ_WRITE_TOKEN,
    });
    if (!blob || blob.statusCode !== 200 || !blob.stream)
      return NextResponse.json(
        { error: 'الإيصال غير موجود.' },
        { status: 404 },
      );
    if (
      !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(
        blob.blob.contentType,
      )
    )
      return NextResponse.json(
        { error: 'نوع الملف غير مدعوم.' },
        { status: 415 },
      );
    return new NextResponse(blob.stream, {
      headers: {
        'Content-Type': blob.blob.contentType,
        'Content-Disposition': 'attachment',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'تعذر تحميل الإيصال.' }, { status: 500 });
  }
}
export async function POST(request: Request, { params }: C) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  let b: unknown;
  try {
    b = await request.json();
  } catch {
    return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
  }
  if (!b || typeof b !== 'object' || Array.isArray(b))
    return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
  const body = b as Record<string, unknown>;
  if (body.decision !== 'verified' && body.decision !== 'rejected')
    return NextResponse.json({ error: 'قرار غير صالح.' }, { status: 400 });
  const reason =
    typeof body.rejection_reason === 'string'
      ? body.rejection_reason.trim()
      : '';
  if (body.decision === 'rejected' && (!reason || reason.length > 1000))
    return NextResponse.json(
      { error: 'سبب الرفض مطلوب بحد أقصى 1000 حرف.' },
      { status: 400 },
    );
  const id = (await params).id;
  const pool = getPool(),
    client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query<{
      id: string;
      product_id: string | null;
      quantity: number;
      payment_status: string;
    }>(
      'SELECT id,product_id,quantity,payment_status FROM public.orders WHERE id=$1 FOR UPDATE',
      [id],
    );
    const order = result.rows[0];
    if (!order || order.payment_status !== 'waiting_confirmation') {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { error: 'الطلب لا ينتظر المراجعة.' },
        { status: 409 },
      );
    }
    if (body.decision === 'verified' && !order.product_id) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { error: 'المنتج غير متاح لمراجعة المخزون.' },
        { status: 409 },
      );
    }
    if (body.decision === 'verified' && order.product_id) {
      const stock = await client.query(
        'UPDATE public.products SET stock_quantity=stock_quantity-$2, in_stock=(stock_quantity-$2>0) WHERE id=$1 AND stock_quantity >= $2 RETURNING stock_quantity',
        [order.product_id, order.quantity],
      );
      if (!stock.rowCount) {
        await client.query('ROLLBACK');
        return NextResponse.json(
          { error: 'المخزون غير كافٍ لتأكيد الطلب.' },
          { status: 409 },
        );
      }
    }
    const updated = await client.query(
      "UPDATE public.orders SET payment_status=$2,payment_rejection_reason=$3,payment_verified_by=$4,payment_verified_at=$5,status=CASE WHEN $2='verified' THEN 'confirmed' ELSE status END,updated_at=now() WHERE id=$1 RETURNING *",
      [
        id,
        body.decision,
        body.decision === 'rejected' ? reason : null,
        body.decision === 'verified' ? a.user.id : null,
        body.decision === 'verified' ? new Date() : null,
      ],
    );
    await client.query('COMMIT');
    const row = updated.rows[0] as Record<string, unknown>;
    await logAdminActivity({
      action:
        body.decision === 'verified'
          ? 'verify_order_payment'
          : 'reject_order_payment',
      entityType: 'order',
      entityId: id,
      adminId: a.user.id,
      newData: row,
    });
    return NextResponse.json(row);
  } catch {
    await client.query('ROLLBACK');
    return NextResponse.json({ error: 'تعذر تحديث الطلب.' }, { status: 500 });
  } finally {
    client.release();
  }
}
