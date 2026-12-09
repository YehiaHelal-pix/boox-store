import { NextResponse } from 'next/server';
import { requireAdminApiAccess } from '@/lib/auth/admin';
import { getOrder } from '@/lib/queries';
export const dynamic = 'force-dynamic';
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  try {
    const o = await getOrder((await params).id);
    return o
      ? NextResponse.json(o)
      : NextResponse.json({ error: 'غير موجود.' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'تعذر تحميل الطلب.' }, { status: 500 });
  }
}
