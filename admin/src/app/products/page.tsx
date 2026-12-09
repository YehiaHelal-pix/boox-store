import Link from 'next/link';
import { requireAdminPage } from '@/lib/auth/admin';
import { listProducts } from '@/lib/queries';
import { AdminShell } from '@/components/AdminShell';
export const dynamic = 'force-dynamic';
export default async function Products({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdminPage();
  const page = Math.max(1, Number((await searchParams).page) || 1),
    rows = await listProducts(page, 20);
  return (
    <AdminShell>
      <div className="row">
        <h1>المنتجات</h1>
        <Link className="button" href="/products/new">
          إضافة منتج
        </Link>
      </div>
      <section className="panel">
        {rows.length ? (
          <table>
            <thead>
              <tr>
                <th>المنتج</th>
                <th>الرابط</th>
                <th>المخزون</th>
                <th>الظهور</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/products/${p.id}`}>
                      {p.name_ar || p.name}
                    </Link>
                  </td>
                  <td>{p.slug}</td>
                  <td>{p.stock_quantity}</td>
                  <td>{p.is_visible ? 'ظاهر' : 'مخفي'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>لا توجد منتجات لعرضها.</p>
        )}
        <p className="row">
          <Link href={`/products?page=${Math.max(1, page - 1)}`}>السابق</Link>
          <span>صفحة {page}</span>
          <Link href={`/products?page=${page + 1}`}>التالي</Link>
        </p>
      </section>
    </AdminShell>
  );
}
