import { NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { normalizeEgyptianPhone } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

interface CreatedOrder { order_number: string }

export async function POST(request: Request) {
  if (!(await enforceRateLimit(`order:${requestIp(request)}`, 8, 60_000))) return NextResponse.json({ error: 'تعذر إتمام الطلب الآن.' }, { status: 429 });
  try {
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 }); }
    if (!body || typeof body !== 'object') return NextResponse.json({ error: 'بيانات الطلب غير مكتملة.' }, { status: 400 });
    const data = body as Record<string, unknown>;
    const productId = typeof data.productId === 'string' && /^[0-9a-f-]{36}$/i.test(data.productId) ? data.productId : null;
    const customerName = typeof data.customerName === 'string' ? data.customerName.trim() : '';
    const phone = typeof data.customerPhone === 'string' ? normalizeEgyptianPhone(data.customerPhone) : null;
    const quantity = typeof data.quantity === 'number' && Number.isInteger(data.quantity) && data.quantity >= 1 && data.quantity <= 10 ? data.quantity : 0;
    if (!productId || !phone || customerName.length < 2 || customerName.length > 120 || !quantity) return NextResponse.json({ error: 'يرجى مراجعة بيانات الطلب.' }, { status: 400 });
    const order = await queryOne<CreatedOrder>(`INSERT INTO public.orders (customer_name, customer_phone, product_id, quantity, total_price) SELECT $1, $2, id, $4, price * $4 FROM public.products WHERE id = $3 AND is_visible = TRUE AND is_available = TRUE AND price_hidden = FALSE AND price_on_inquiry = FALSE AND price IS NOT NULL RETURNING order_number`, [customerName, phone, productId, quantity]);
    if (!order) return NextResponse.json({ error: 'لا يمكن إتمام الطلب عبر الموقع الآن. يمكنك طلب التنبيه عند توفر المنتج.' }, { status: 409 });
    return NextResponse.json({ orderNumber: order.order_number }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'تعذر إتمام الطلب الآن.' }, { status: 500 });
  }
}
