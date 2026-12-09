import { NextResponse } from 'next/server';
import { query, getPool } from '@/lib/db';
import { requireAdminApiAccess } from '@/lib/auth/admin';
import { productFields, validateProduct } from '@/lib/product-input';
type C = { params: Promise<{ id: string }> };
export const dynamic = 'force-dynamic';
export async function GET(_: Request, { params }: C) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  try {
    const rows = await query('SELECT * FROM public.products WHERE id=$1', [
      (await params).id,
    ]);
    return rows[0]
      ? NextResponse.json(rows[0])
      : NextResponse.json({ error: 'غير موجود.' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'تعذر تحميل المنتج.' }, { status: 500 });
  }
}
export async function PUT(req: Request, { params }: C) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  let b: unknown;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
  }
  const v = validateProduct(b);
  if (v.error) return NextResponse.json({ error: v.error }, { status: 400 });
  try {
    const id = (await params).id,
      n = [...productFields];
    const sets = n.map((k, i) => `${k}=$${i + 1}`).join(',');
    const r = await getPool().query(
      `UPDATE public.products SET ${sets},updated_at=now() WHERE id=$${n.length + 1} RETURNING *`,
      [...n.map((k) => v.value![k]), id],
    );
    return r.rows[0]
      ? NextResponse.json(r.rows[0])
      : NextResponse.json({ error: 'غير موجود.' }, { status: 404 });
  } catch (error) {
    const dbError = error as { code?: string; constraint?: string };
    if (dbError.code === '23505' && dbError.constraint === 'products_slug_key')
      return NextResponse.json({ error: 'رابط المنتج مستخدم بالفعل.' }, { status: 409 });
    return NextResponse.json({ error: 'تعذر حفظ المنتج.' }, { status: 500 });
  }
}
export async function DELETE(_: Request, { params }: C) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  try {
    const id = (await params).id;
    const related = await query<{ exists: boolean }>(
      'SELECT EXISTS(SELECT 1 FROM public.orders WHERE product_id=$1) AS exists',
      [id],
    );
    if (related[0]?.exists)
      return NextResponse.json(
        { error: 'لا يمكن إخفاء منتج مرتبط بطلبات.' },
        { status: 409 },
      );
    const r = await getPool().query(
      'UPDATE public.products SET is_visible=false,updated_at=now() WHERE id=$1 RETURNING id,is_visible',
      [id],
    );
    return r.rows[0]
      ? NextResponse.json(r.rows[0])
      : NextResponse.json({ error: 'غير موجود.' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'تعذر إخفاء المنتج.' }, { status: 500 });
  }
}
