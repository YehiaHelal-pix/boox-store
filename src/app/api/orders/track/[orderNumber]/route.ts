import { NextResponse } from 'next/server';
import { getPaymentTracking } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

interface RouteContext { params: Promise<{ orderNumber: string }> }
export async function POST(request: Request, context: RouteContext) {
  if (!(await enforceRateLimit(`track:${requestIp(request)}`, 20, 60_000))) return NextResponse.json({ error: 'تعذر متابعة الطلب الآن.' }, { status: 429 });
  try {
    const { orderNumber } = await context.params;
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'بيانات الطلب غير صحيحة.' }, { status: 400 });
    }
    const phone = body && typeof body === 'object' && 'phone' in body && typeof body.phone === 'string' ? body.phone : '';
    if (!phone) return NextResponse.json({ error: 'أدخل رقم الهاتف المستخدم في الطلب.' }, { status: 400 });
    const status = await getPaymentTracking(orderNumber, phone);
    if (!status) return NextResponse.json({ error: 'لم يتم العثور على الطلب.' }, { status: 404 });
    return NextResponse.json({ orderNumber: status.order_number, paymentStatus: status.payment_status, rejectionReason: status.payment_rejection_reason, updatedAt: status.updated_at });
  } catch {
    return NextResponse.json({ error: 'تعذر متابعة الطلب الآن.' }, { status: 500 });
  }
}
