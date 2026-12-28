import { head } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { canSubmitPaymentProof, submitPaymentProof } from '@/lib/queries';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';

interface RouteContext { params: Promise<{ orderNumber: string }> }
const validReceiptHost = (host: string) => host === process.env.BLOB_V2_STORE_HOST;

export async function POST(request: Request, context: RouteContext) {
  if (!(await enforceRateLimit(`payment:${requestIp(request)}`, 5, 60_000))) return NextResponse.json({ error: 'تعذر إرسال إثبات الدفع الآن.' }, { status: 429 });
  // Set once the blob exists. Until the payment row links to it, every
  // failure path must delete it — otherwise failed submissions orphan
  // private payment evidence in the store forever.
  let stored: { url: string; pathname: string; contentType: string } | null = null;
  let linked = false;
  const discardStoredReceipt = async () => {
    if (!stored || linked) return;
    try {
      const { deletePaymentReceipt } = await import('@/lib/receipts');
      await deletePaymentReceipt(stored.url);
    } catch {
      // Cleanup failure must not mask the original response. Log only the
      // pathname (order number + uuid) so the orphan can be swept manually.
      console.error('Failed to delete orphaned payment receipt:', stored.pathname);
    }
  };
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
    stored = await storePaymentReceipt(orderNumber, receipt);
    const url = new URL(stored.url);
    if (!validReceiptHost(url.hostname) || url.pathname !== `/${stored.pathname}` || !stored.pathname.startsWith(`receipts/${orderNumber}/`)) {
      await discardStoredReceipt();
      return NextResponse.json({ error: 'تعذر التحقق من ملف الإيصال.' }, { status: 400 });
    }
    const blob = await head(stored.url, { token });
    // Stored images are always re-encoded WebP and PDFs stay PDF, so the
    // blob must report exactly the content type we stored — anything else
    // means the object is not the one we sanitised.
    const blobContentType = blob.contentType.split(';')[0].trim().toLowerCase();
    const storedContentType = stored.contentType.split(';')[0].trim().toLowerCase();
    if (blobContentType !== storedContentType || !['image/webp', 'application/pdf'].includes(blobContentType) || blob.size < 1 || blob.size > 10 * 1024 * 1024) {
      await discardStoredReceipt();
      return NextResponse.json({ error: 'نوع ملف الإيصال غير مقبول.' }, { status: 400 });
    }
    const result = await submitPaymentProof({ orderNumber, customerPhone: phone, transactionReference, receiptUrl: stored.url });
    if (!result) {
      await discardStoredReceipt();
      return NextResponse.json({ error: 'تعذر ربط الإثبات بهذا الطلب.' }, { status: 404 });
    }
    linked = true;
    return NextResponse.json({ status: result.payment_status }, { status: 200 });
  } catch {
    // Covers head()/submitPaymentProof() throwing after the blob was
    // stored, as well as failures before any blob exists (no-op then).
    await discardStoredReceipt();
    return NextResponse.json({ error: 'تعذر إرسال إثبات الدفع الآن.' }, { status: 400 });
  }
}
