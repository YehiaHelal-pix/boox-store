import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getAuthSession } from '@/lib/auth/server';
import { queryOne } from '@/lib/db';
import { normalizeEgyptianPhone } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';
import type { CustomerProfileRow } from '@/types/database';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const originOrReferer = request.headers.get('origin') ?? request.headers.get('referer');
  const allowedOrigins = process.env.NODE_ENV === 'production'
    ? ['boox-store.vercel.app', 'booxstore.dev', ...(process.env.VERCEL_URL ? [process.env.VERCEL_URL] : [])]
    : ['localhost:3000'];
  let requestHostname: string | null = null;
  try {
    if (originOrReferer) requestHostname = new URL(originOrReferer).hostname;
  } catch {
    requestHostname = null;
  }
  const allowedHostnames = allowedOrigins.map((origin) => new URL(`https://${origin}`).hostname);
  if (!requestHostname || !allowedHostnames.includes(requestHostname)) {
    return NextResponse.json({ error: 'تعذر إكمال الطلب الآن.' }, { status: 403 });
  }

  let session: Awaited<ReturnType<typeof getAuthSession>>;
  try {
    session = await getAuthSession();
  } catch (error) {
    console.error('Unable to read session for customer phone profile.', error);
    return NextResponse.json({ error: 'تعذر إكمال الطلب الآن.' }, { status: 503 });
  }

  const email = session?.user?.email;
  if (typeof email !== 'string' || !email.trim()) {
    return NextResponse.json({ error: 'يرجى تسجيل الدخول أولاً.' }, { status: 401 });
  }

  const emailHash = createHash('sha256').update(email).digest('hex');
  const rateKey = `profile:phone:ip:${requestIp(request)}:email:${emailHash}`;
  if (!(await enforceRateLimit(rateKey, 10, 60 * 60_000))) {
    return NextResponse.json({ error: 'حاول مرة أخرى لاحقاً.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'البيانات غير مكتملة.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body) || typeof (body as Record<string, unknown>).phone !== 'string') {
    return NextResponse.json({ error: 'أدخل رقم هاتف صحيحاً.' }, { status: 400 });
  }

  const phone = normalizeEgyptianPhone((body as { phone: string }).phone);
  if (!phone) return NextResponse.json({ error: 'أدخل رقم هاتف صحيحاً.' }, { status: 400 });

  try {
    await queryOne<CustomerProfileRow>(
      `INSERT INTO public.customer_profiles (email, phone)
       VALUES ($1, $2)
       ON CONFLICT (email) DO UPDATE SET phone = EXCLUDED.phone, updated_at = now()
       RETURNING id, email, phone, created_at, updated_at`,
      [email, phone],
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Unable to save customer phone profile.', error);
    return NextResponse.json({ error: 'تعذر حفظ رقم الهاتف الآن.' }, { status: 503 });
  }
}
