import { NextResponse } from 'next/server';
import { query, getPool } from '@/lib/db';
import { requireAdminApiAccess } from '@/lib/auth/admin';
import { validateProduct, productFields } from '@/lib/product-input';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  const p = new URL(req.url).searchParams,
    page = Number(p.get('page') ?? 1),
    limit = Number(p.get('limit') ?? 20);
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  )
    return NextResponse.json(
      { error: 'بيانات الصفحة غير صالحة.' },
      { status: 400 },
    );
  try {
    return NextResponse.json({
      products: await query(
        'SELECT * FROM public.products ORDER BY created_at DESC,id DESC LIMIT $1 OFFSET $2',
        [limit, (page - 1) * limit],
      ),
      page,
      limit,
    });
  } catch {
    return NextResponse.json(
      { error: 'تعذر تحميل المنتجات.' },
      { status: 500 },
    );
  }
}
export async function POST(req: Request) {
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
    const names = [...productFields];
    const vals = names.map((k) => v.value![k]);
    const placeholders = names.map((_, i) => `$${i + 1}`).join(',');
    const row = await getPool().query(
      `INSERT INTO public.products (${names.join(',')}) VALUES (${placeholders}) RETURNING *`,
      vals,
    );
    return NextResponse.json(row.rows[0], { status: 201 });
  } catch (error) {
    const dbError = error as { code?: string; constraint?: string };
    if (dbError.code === '23505' && dbError.constraint === 'products_slug_key')
      return NextResponse.json({ error: 'رابط المنتج مستخدم بالفعل.' }, { status: 409 });
    return NextResponse.json({ error: 'تعذر حفظ المنتج.' }, { status: 500 });
  }
}
