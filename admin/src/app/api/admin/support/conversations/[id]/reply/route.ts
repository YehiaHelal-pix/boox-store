import { NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { requireAdminApiAccess } from '@/lib/auth/admin';
export const dynamic = 'force-dynamic';
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const a = await requireAdminApiAccess();
  if ('response' in a) return a.response;
  let b: unknown;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
  }
  const body =
    b && typeof b === 'object' && !Array.isArray(b)
      ? (b as Record<string, unknown>).body
      : null;
  if (
    typeof body !== 'string' ||
    body.trim().length < 1 ||
    body.trim().length > 4000
  )
    return NextResponse.json(
      { error: 'الرسالة يجب أن تكون من 1 إلى 4000 حرف.' },
      { status: 400 },
    );
  try {
    const id = (await params).id;
    const conversation = await queryOne<{ id: string; status: string }>(
      'SELECT id,status FROM public.support_conversations WHERE id=$1', [id],
    );
    if (!conversation) return NextResponse.json({ error: 'غير موجود.' }, { status: 404 });
    if (conversation.status === 'closed')
      return NextResponse.json({ error: 'لا يمكن الرد على محادثة مغلقة.' }, { status: 409 });
    const row = await queryOne(
      "INSERT INTO public.support_messages (conversation_id,role,source,body,source_ref) VALUES ($1,'admin','admin',$2,$3) RETURNING *",
      [id, body.trim(), a.user.id],
    );
    return NextResponse.json(row, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'تعذر إرسال الرد.' }, { status: 500 });
  }
}
