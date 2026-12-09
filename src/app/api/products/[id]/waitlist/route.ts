import { NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { normalizeEgyptianPhone } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

interface Context { params: Promise<{ id: string }> }
export async function POST(request: Request, context: Context) {
  if (!(await enforceRateLimit(`waitlist:${requestIp(request)}`, 8, 60_000))) return NextResponse.json({ error: 'تعذر تسجيل الطلب.' }, { status: 429 });
  try {
    const { id } = await context.params;
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 }); }
    if (!body || typeof body !== 'object' || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
    const data = body as Record<string, unknown>;
    const name = typeof data.customerName === 'string' ? data.customerName.trim() : '';
    const phone = typeof data.customerPhone === 'string' ? normalizeEgyptianPhone(data.customerPhone) : null;
    if (name.length < 2 || name.length > 120 || !phone) return NextResponse.json({ error: 'يرجى مراجعة البيانات.' }, { status: 400 });
    const product = await queryOne<{ id: string }>(`SELECT id FROM public.products WHERE id = $1 AND is_visible = TRUE AND is_available = FALSE LIMIT 1`, [id]);
    if (!product) return NextResponse.json({ error: 'تعذر تسجيل الطلب.' }, { status: 404 });
    await queryOne(`INSERT INTO public.callback_requests (product_id, customer_name, customer_phone) VALUES ($1, $2, $3) ON CONFLICT (product_id, customer_phone) DO NOTHING RETURNING id`, [id, name, phone]);
    return NextResponse.json({ accepted: true }, { status: 201 });
  } catch { return NextResponse.json({ error: 'تعذر تسجيل الطلب.' }, { status: 500 }); }
}
