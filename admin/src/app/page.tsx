import { requireAdminPage } from '@/lib/auth/admin';
import { getDashboardCounts } from '@/lib/queries';
import { AdminShell } from '@/components/AdminShell';
export const dynamic = 'force-dynamic';
export default async function DashboardPage() {
  await requireAdminPage();
  const counts = await getDashboardCounts();
  return (
    <AdminShell>
      <h1>لوحة المتابعة</h1>
      <section className="grid">
        {[
          ['طلبات بانتظار مراجعة الدفع', counts.awaiting_payment_review],
          ['إجمالي المنتجات', counts.total_products],
          ['محادثات الدعم النشطة', counts.active_conversations],
          ['طلبات جديدة', counts.new_leads],
        ].map(([label, value]) => (
          <article className="card" key={label}>
            <p className="muted">{label}</p>
            <strong>{value}</strong>
          </article>
        ))}
      </section>
    </AdminShell>
  );
}
