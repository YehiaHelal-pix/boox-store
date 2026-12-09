import { NextResponse } from 'next/server';
import { isOtpPurpose, sendOtp } from '@/lib/auth/otp';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!(await enforceRateLimit(`otp:send:ip:${requestIp(request)}`, 10, 60 * 60_000))) {
    return NextResponse.json({ error: 'حاول مرة أخرى لاحقاً.' }, { status: 429 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'البيانات غير مكتملة.' }, { status: 400 }); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'البيانات غير مكتملة.' }, { status: 400 });
  const input = body as Record<string, unknown>;
  if (typeof input.email !== 'string' || typeof input.phone !== 'string' || !isOtpPurpose(input.purpose)) {
    return NextResponse.json({ error: 'أدخل البريد الإلكتروني ورقم الهاتف.' }, { status: 400 });
  }
  try {
    const result = await sendOtp({ email: input.email, phone: input.phone, purpose: input.purpose });
    if (result === 'invalid') return NextResponse.json({ error: 'تحقق من البريد الإلكتروني ورقم الهاتف.' }, { status: 400 });
    if (result === 'limited') return NextResponse.json({ error: 'يمكنك طلب رمز جديد بعد قليل.' }, { status: 429 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'تعذر إرسال الرمز الآن.' }, { status: 503 });
  }
}
