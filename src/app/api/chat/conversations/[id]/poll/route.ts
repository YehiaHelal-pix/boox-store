import { NextResponse } from 'next/server';
import { normalizeEgyptianPhone, pollSupportMessages } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';
interface RouteContext { params: Promise<{ id: string }> }

export async function POST(request: Request, context: RouteContext) {
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: 'بيانات المحادثة غير صحيحة.' }, { status: 400 }); }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return NextResponse.json({ error: 'بيانات المحادثة غير صحيحة.' }, { status: 400 });
  const body = input as Record<string, unknown>;
  const phone = typeof body.phone === 'string' ? normalizeEgyptianPhone(body.phone) : null;
  const after = typeof body.after === 'string' ? body.after : undefined;
  if (!phone || (body.after !== undefined && after === undefined)) return NextResponse.json({ error: 'بيانات المحادثة غير صحيحة.' }, { status: 400 });
  if (!(await enforceRateLimit(`chat:poll:${requestIp(request)}`, 60, 60_000))) return NextResponse.json({ error: 'حاول تحديث المحادثة بعد قليل.' }, { status: 429 });
  try {
    const { id } = await context.params;
    const result = await pollSupportMessages(id, phone, after);
    if (!result) return NextResponse.json({ error: 'المحادثة غير متاحة.' }, { status: 404 });
    return NextResponse.json(result);
  } catch { return NextResponse.json({ error: 'تعذر تحميل المحادثة الآن.' }, { status: 500 }); }
}
