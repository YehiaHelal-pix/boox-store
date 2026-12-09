import Link from 'next/link';
import { requireAdminPage } from '@/lib/auth/admin';
import { listOrders } from '@/lib/queries';
import { AdminShell } from '@/components/AdminShell';
export const dynamic = 'force-dynamic';
export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdminPage();
  const page = Math.max(1, Number((await searchParams).page) || 1),
    orders = await listOrders(page, 20);
  return (
    <AdminShell>
      <h1>الطلبات</h1>
      <section className="panel">
        {orders.length ? (
          <table>
            <thead>
              <tr>
                <th>رقم الطلب</th>
                <th>العميل</th>
                <th>المنتج</th>
                <th>الإجمالي</th>
                <th>مرجع التحويل</th>
                <th>الحالة</th>
                <th>التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/orders/${o.id}`}>{o.order_number}</Link>
                  </td>
                  <td>
                    {o.customer_name}
                    <br />
                    {o.customer_phone}
                  </td>
                  <td>{o.product_name ?? '—'}</td>
                  <td>{o.total_price ?? '—'}</td>
                  <td>{o.payment_transaction_reference ?? '—'}</td>
                  <td>{o.payment_status}</td>
                  <td>{o.created_at.toLocaleString('ar-EG')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>لا توجد طلبات حالياً.</p>
        )}
        <p>
          <Link href={`/orders?page=${page + 1}`}>الطلبات الأقدم</Link>
        </p>
      </section>
    </AdminShell>
  );
}
