import { notFound } from 'next/navigation';
import { requireAdminPage } from '@/lib/auth/admin';
import { getOrder } from '@/lib/queries';
import { AdminShell } from '@/components/AdminShell';
import { PaymentReview } from '@/components/PaymentReview';
export const dynamic = 'force-dynamic';
export default async function OrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const o = await getOrder((await params).id);
  if (!o) notFound();
  return (
    <AdminShell>
      <h1>الطلب {o.order_number}</h1>
      <section className="panel">
        <p>العميل: {o.customer_name}</p>
        <p>الهاتف: {o.customer_phone}</p>
        <p>العنوان: {o.customer_address ?? '—'}</p>
        <p>
          المنتج: {o.product_name ?? '—'} × {o.quantity}
        </p>
        <p>الإجمالي: {o.total_price ?? '—'}</p>
        <p>مرجع التحويل: {o.payment_transaction_reference ?? '—'}</p>
        <p>حالة الدفع: {o.payment_status}</p>
        {o.payment_rejection_reason && (
          <p>سبب الرفض: {o.payment_rejection_reason}</p>
        )}
      </section>
      {o.payment_status === 'waiting_confirmation' && (
        <PaymentReview id={o.id} hasReceipt={Boolean(o.payment_receipt_url)} />
      )}
    </AdminShell>
  );
}
