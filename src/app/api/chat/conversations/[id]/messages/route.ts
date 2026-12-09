import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { normalizeEgyptianPhone, sendSupportMessage } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';
interface RouteContext { params: Promise<{ id: string }> }

export async function POST(request: Request, context: RouteContext) {
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: 'بيانات الرسالة غير صحيحة.' }, { status: 400 }); }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return NextResponse.json({ error: 'بيانات الرسالة غير صحيحة.' }, { status: 400 });
  const body = input as Record<string, unknown>;
  const phone = typeof body.phone === 'string' ? normalizeEgyptianPhone(body.phone) : null;
  const message = typeof body.body === 'string' ? body.body.trim() : '';
  if (!phone || message.length < 1 || message.length > 4000) return NextResponse.json({ error: 'أدخل رسالة من 1 إلى 4000 حرف ورقم هاتف صحيح.' }, { status: 400 });
  const keyPhone = createHash('sha256').update(phone).digest('hex');
  if (!(await enforceRateLimit(`chat:send:${requestIp(request)}:${keyPhone}`, 30, 60_000))) return NextResponse.json({ error: 'أرسلت رسائل كثيرة. حاول بعد قليل.' }, { status: 429 });
  try {
    const { id } = await context.params;
    const result = await sendSupportMessage(id, phone, message);
    if (!result) return NextResponse.json({ error: 'المحادثة غير متاحة.' }, { status: 404 });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof Error && error.message === 'SUPPORT_CLOSED') return NextResponse.json({ error: 'هذه المحادثة مغلقة.' }, { status: 409 });
    return NextResponse.json({ error: 'تعذر إرسال الرسالة الآن.' }, { status: 500 });
  }
}
