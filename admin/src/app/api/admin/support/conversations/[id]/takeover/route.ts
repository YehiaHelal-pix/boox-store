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
    const id = (await params).id;
    const r = await queryOne(
      "UPDATE public.support_conversations SET status='handed_off',updated_at=now() WHERE id=$1 AND status<>'closed' RETURNING id",
      [id],
    );
    if (!r)
      return NextResponse.json(
        { error: 'المحادثة غير متاحة.' },
        { status: 409 },
      );
    await queryOne(
      "INSERT INTO public.support_handoffs (conversation_id,reason,admin_id) VALUES ($1,'admin_takeover',$2) RETURNING id",
      [id, a.user.id],
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: 'تعذر استلام المحادثة.' },
      { status: 500 },
    );
  }
}
