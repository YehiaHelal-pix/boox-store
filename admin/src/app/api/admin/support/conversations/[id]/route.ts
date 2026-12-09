import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { requireAdminApiAccess } from '@/lib/auth/admin';
export const dynamic = 'force-dynamic';
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  try {
    const id = (await params).id,
      conversation = await query(
        'SELECT * FROM public.support_conversations WHERE id=$1',
        [id],
      );
    if (!conversation[0])
      return NextResponse.json({ error: 'غير موجود.' }, { status: 404 });
    const messages = await query(
      'SELECT * FROM public.support_messages WHERE conversation_id=$1 ORDER BY created_at,id',
      [id],
    );
    return NextResponse.json({ conversation: conversation[0], messages });
  } catch {
    return NextResponse.json(
      { error: 'تعذر تحميل المحادثة.' },
      { status: 500 },
    );
  }
}
