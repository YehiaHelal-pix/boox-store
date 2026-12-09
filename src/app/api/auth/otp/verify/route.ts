import { NextResponse } from 'next/server';
import { isOtpPurpose, verifyOtp } from '@/lib/auth/otp';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!(await enforceRateLimit(`otp:verify:ip:${requestIp(request)}`, 20, 60 * 60_000))) {
    return NextResponse.json({ error: 'حاول مرة أخرى لاحقاً.' }, { status: 429 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'البيانات غير مكتملة.' }, { status: 400 }); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'البيانات غير مكتملة.' }, { status: 400 });
  const input = body as Record<string, unknown>;
  if (typeof input.email !== 'string' || typeof input.phone !== 'string' || typeof input.code !== 'string' || !isOtpPurpose(input.purpose)) {
    return NextResponse.json({ error: 'أدخل الرمز المكوّن من 6 أرقام.' }, { status: 400 });
  }
  try {
    if (!(await verifyOtp({ email: input.email, phone: input.phone, code: input.code, purpose: input.purpose }))) {
      return NextResponse.json({ error: 'الرمز غير صحيح أو انتهت صلاحيته.' }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'تعذر التحقق من الرمز الآن.' }, { status: 503 });
  }
}
