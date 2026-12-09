import { notFound } from 'next/navigation';
import { requireAdminPage } from '@/lib/auth/admin';
import { queryOne } from '@/lib/db';
import type { ProductRow } from '@/types/database';
import { AdminShell } from '@/components/AdminShell';
import { ProductEditor } from '@/components/ProductEditor';
export const dynamic = 'force-dynamic';
export default async function EditProduct({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const p = await queryOne<ProductRow>(
    'SELECT * FROM public.products WHERE id=$1',
    [(await params).id],
  );
  if (!p) notFound();
  return (
    <AdminShell>
      <h1>تعديل المنتج</h1>
      <ProductEditor product={p} />
    </AdminShell>
  );
}
