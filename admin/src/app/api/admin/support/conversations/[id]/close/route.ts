import { NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { requireAdminApiAccess } from '@/lib/auth/admin';
export const dynamic = 'force-dynamic';
export async function POST(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  try {
    const r = await queryOne(
      "UPDATE public.support_conversations SET status='closed',updated_at=now() WHERE id=$1 RETURNING id,status",
      [(await params).id],
    );
    return r
      ? NextResponse.json(r)
      : NextResponse.json({ error: 'غير موجود.' }, { status: 404 });
  } catch {
    return NextResponse.json(
      { error: 'تعذر إغلاق المحادثة.' },
      { status: 500 },
    );
  }
}
