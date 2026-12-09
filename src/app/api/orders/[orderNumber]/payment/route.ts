import { head } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { canSubmitPaymentProof, submitPaymentProof } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

interface RouteContext { params: Promise<{ orderNumber: string }> }
const validReceiptHost = (host: string) => host === process.env.BLOB_V2_STORE_HOST;

export async function POST(request: Request, context: RouteContext) {
  if (!(await enforceRateLimit(`payment:${requestIp(request)}`, 5, 60_000))) return NextResponse.json({ error: 'تعذر إرسال إثبات الدفع الآن.' }, { status: 429 });
  try {
    const { orderNumber } = await context.params;
    const form = await request.formData();
    const phone = form.get('customerPhone');
    const reference = form.get('transactionReference');
    const receipt = form.get('receipt');
    if (typeof phone !== 'string' || typeof reference !== 'string' || !(receipt instanceof File)) return NextResponse.json({ error: 'يرجى إكمال بيانات الدفع.' }, { status: 400 });
    const transactionReference = reference.trim();
    if (transactionReference.length < 1 || transactionReference.length > 200 || receipt.size < 1 || receipt.size > 10 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(receipt.type)) {
      return NextResponse.json({ error: 'يرجى مراجعة بيانات الإيصال.' }, { status: 400 });
    }
    if (!(await canSubmitPaymentProof(orderNumber, phone))) return NextResponse.json({ error: 'تعذر ربط الإثبات بهذا الطلب.' }, { status: 404 });
    const token = process.env.BLOB_V2_READ_WRITE_TOKEN;
    if (!process.env.BLOB_V2_STORE_HOST || !token) return NextResponse.json({ error: 'تعذر التحقق من ملف الإيصال.' }, { status: 400 });
    const { storePaymentReceipt } = await import('@/lib/receipts');
    const stored = await storePaymentReceipt(orderNumber, receipt);
    const url = new URL(stored.url);
    if (!validReceiptHost(url.hostname) || url.pathname !== `/${stored.pathname}` || !stored.pathname.startsWith(`receipts/${orderNumber}/`)) {
      return NextResponse.json({ error: 'تعذر التحقق من ملف الإيصال.' }, { status: 400 });
    }
    const blob = await head(stored.url, { token });
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(blob.contentType) || blob.size < 1 || blob.size > 10 * 1024 * 1024) return NextResponse.json({ error: 'نوع ملف الإيصال غير مقبول.' }, { status: 400 });
    const result = await submitPaymentProof({ orderNumber, customerPhone: phone, transactionReference, receiptUrl: stored.url });
    if (!result) return NextResponse.json({ error: 'تعذر ربط الإثبات بهذا الطلب.' }, { status: 404 });
    return NextResponse.json({ status: result.payment_status }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'تعذر إرسال إثبات الدفع الآن.' }, { status: 400 });
  }
}
