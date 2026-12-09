import Link from 'next/link';
import { requireAdminPage } from '@/lib/auth/admin';
import { query } from '@/lib/db';
import { AdminShell } from '@/components/AdminShell';
export const dynamic = 'force-dynamic';
export default async function Support({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  await requireAdminPage();
  const params = await searchParams,
    status = params.status || 'active',
    page = Math.max(1, Number(params.page) || 1);
  const rows = await query<{
    id: string;
    customer_name: string | null;
    customer_phone: string;
    status: string;
    created_at: Date;
  }>(
    'SELECT id,customer_name,customer_phone,status,created_at FROM public.support_conversations WHERE status=$1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
    [status, 20, (page - 1) * 20],
  );
  return (
    <AdminShell>
      <h1>صندوق الدعم</h1>
      <nav className="row">
        {['active', 'handed_off', 'closed'].map((s) => (
          <Link className="button" href={`/support?status=${s}`} key={s}>
            {s}
          </Link>
        ))}
      </nav>
      <section className="panel">
        {rows.length ? (
          rows.map((r) => (
            <p key={r.id}>
              <Link href={`/support/${r.id}`}>
                {r.customer_name || 'عميل'} · {r.customer_phone} · {r.status}
              </Link>
            </p>
          ))
        ) : (
          <p>لا توجد محادثات في هذا القسم.</p>
        )}
        <p className="row">
          <Link
            href={`/support?status=${status}&page=${Math.max(1, page - 1)}`}
          >
            السابق
          </Link>
          <span>صفحة {page}</span>
          <Link href={`/support?status=${status}&page=${page + 1}`}>
            التالي
          </Link>
        </p>
      </section>
    </AdminShell>
  );
}
