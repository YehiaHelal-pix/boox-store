import { requireAdminPage } from '@/lib/auth/admin';
import { AdminShell } from '@/components/AdminShell';
import { ProductEditor } from '@/components/ProductEditor';
export const dynamic = 'force-dynamic';
export default async function NewProduct() {
  await requireAdminPage();
  return (
    <AdminShell>
      <h1>إضافة منتج</h1>
      <ProductEditor />
    </AdminShell>
  );
}
