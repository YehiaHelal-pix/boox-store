import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getAuthSession } from '@/lib/auth/server';
import { normalizeEgyptianPhone, startSupportConversation } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

function sessionIdentity(value: unknown): { phone: string; name?: string } | null {
  if (!value || typeof value !== 'object') return null;
  const session = value as Record<string, unknown>;
  const user = session.user && typeof session.user === 'object' ? session.user as Record<string, unknown> : null;
  const phone = user && (typeof user.phoneNumber === 'string' ? user.phoneNumber : typeof user.phone === 'string' ? user.phone : null);
  if (!phone) return null;
  const normalized = normalizeEgyptianPhone(phone);
  return normalized ? { phone: normalized, name: typeof user?.name === 'string' ? user.name : undefined } : null;
}

export async function POST(request: Request) {
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: 'بيانات المحادثة غير صحيحة.' }, { status: 400 }); }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return NextResponse.json({ error: 'بيانات المحادثة غير صحيحة.' }, { status: 400 });
  const body = input as Record<string, unknown>;
  let signedIn: { phone: string; name?: string } | null;
  try { signedIn = sessionIdentity(await getAuthSession()); }
  catch { return NextResponse.json({ error: 'تعذر بدء المحادثة الآن.' }, { status: 500 }); }
  const submittedPhone = typeof body.phone === 'string' ? normalizeEgyptianPhone(body.phone) : null;
  const phone = signedIn?.phone ?? submittedPhone;
  const name = signedIn?.name ?? (typeof body.name === 'string' ? body.name.trim() : undefined);
  if (!phone || (!signedIn && (!name || name.length > 120))) return NextResponse.json({ error: 'أدخل الاسم ورقم هاتف مصري صحيح.' }, { status: 400 });
  const keyPhone = createHash('sha256').update(phone).digest('hex');
  if (!(await enforceRateLimit(`chat:start:${requestIp(request)}:${keyPhone}`, 10, 3_600_000))) return NextResponse.json({ error: 'حاول بدء المحادثة لاحقاً.' }, { status: 429 });
  try {
    const conversation = await startSupportConversation(phone, name);
    return NextResponse.json({ conversation, phone }, { status: 200 });
  } catch { return NextResponse.json({ error: 'تعذر بدء المحادثة الآن.' }, { status: 500 }); }
}
