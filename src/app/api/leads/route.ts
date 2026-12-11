import { NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { normalizeEgyptianPhone } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

export async function POST(request: Request) {
  if (!(await enforceRateLimit(`lead:${requestIp(request)}`, 8, 60_000))) return NextResponse.json({ error: 'تعذر إرسال الطلب الآن.' }, { status: 429 });
  try {
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 }); }
    if (!body || typeof body !== 'object') return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
    const data = body as Record<string, unknown>;
    const productId = typeof data.productId === 'string' && /^[0-9a-f-]{36}$/i.test(data.productId) ? data.productId : null;
    const name = typeof data.customerName === 'string' ? data.customerName.trim() : '';
    const phone = typeof data.customerPhone === 'string' ? normalizeEgyptianPhone(data.customerPhone) : null;
    if (!productId || name.length < 2 || name.length > 120 || !phone) return NextResponse.json({ error: 'يرجى مراجعة البيانات.' }, { status: 400 });
    const product = await queryOne<{ id: string; name: string }>(`SELECT id, name FROM public.products WHERE id = $1 AND is_visible = TRUE AND (condition = 'like_new' OR (condition = 'new' AND (price IS NULL OR price_hidden = TRUE))) LIMIT 1`, [productId]);
    if (!product) return NextResponse.json({ error: 'تعذر إرسال الطلب الآن.' }, { status: 404 });
    await queryOne(`INSERT INTO public.leads (product_id, product_name, customer_name, customer_phone, source) VALUES ($1, $2, $3, $4, 'quote_request') ON CONFLICT (product_id, customer_phone, source) DO NOTHING RETURNING id`, [product.id, product.name, name, phone]);
    return NextResponse.json({ accepted: true }, { status: 201 });
  } catch { return NextResponse.json({ error: 'تعذر إرسال الطلب الآن.' }, { status: 500 }); }
}
