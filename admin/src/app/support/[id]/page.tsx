import { notFound } from 'next/navigation';
import { requireAdminPage } from '@/lib/auth/admin';
import { query, queryOne } from '@/lib/db';
import { AdminShell } from '@/components/AdminShell';
import { SupportThread } from '@/components/SupportThread';
export const dynamic = 'force-dynamic';
export default async function Conversation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const id = (await params).id,
    c = await queryOne<{
      customer_name: string | null;
      customer_phone: string;
      status: string;
    }>(
      'SELECT customer_name,customer_phone,status FROM public.support_conversations WHERE id=$1',
      [id],
    );
  if (!c) notFound();
  const messages = await query<{
    id: string;
    role: string;
    body: string;
    created_at: Date;
  }>(
    'SELECT id,role,body,created_at FROM public.support_messages WHERE conversation_id=$1 ORDER BY created_at,id',
    [id],
  );
  return (
    <AdminShell>
      <h1>محادثة الدعم</h1>
      <p>
        {c.customer_name ?? 'عميل'} · {c.customer_phone} · {c.status}
      </p>
      <SupportThread
        id={id}
        initialMessages={messages.map((m) => ({
          ...m,
          created_at: m.created_at.toISOString(),
        }))}
      />
    </AdminShell>
  );
}
