import { NextResponse } from 'next/server';
import { redirect } from 'next/navigation';
import { getAuthSession, isAdminUser } from '@/lib/auth/server';
export type AdminUser = { id: string; email: string | null };
export async function requireAdminApiAccess(): Promise<
  { user: AdminUser } | { response: NextResponse }
> {
  const session = await getAuthSession();
  if (!session?.user)
    return {
      response: NextResponse.json(
        { error: 'يرجى تسجيل الدخول.' },
        { status: 401 },
      ),
    };
  if (!(await isAdminUser(session.user.id)))
    return {
      response: NextResponse.json(
        { error: 'لا يمكن الوصول إلى هذه الصفحة.' },
        { status: 403 },
      ),
    };
  return { user: { id: session.user.id, email: session.user.email ?? null } };
}
export async function requireAdminPage(): Promise<AdminUser> {
  const session = await getAuthSession();
  if (!session?.user) redirect('/login');
  if (!(await isAdminUser(session.user.id))) redirect('/no-access');
  return { id: session.user.id, email: session.user.email ?? null };
}
