import { NextResponse } from 'next/server';
import { requireAdminApiAccess } from '@/lib/auth/admin';
import { listOrders } from '@/lib/queries';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const auth = await requireAdminApiAccess();
  if ('response' in auth) return auth.response;
  const p = new URL(request.url).searchParams;
  const page = Number(p.get('page') ?? 1),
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
      orders: await listOrders(page, limit),
      page,
      limit,
    });
  } catch {
    return NextResponse.json({ error: 'تعذر تحميل الطلبات.' }, { status: 500 });
  }
}
