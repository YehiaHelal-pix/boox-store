import { createNeonAuth } from '@neondatabase/auth/next/server';
import { queryOne } from '@/lib/db';
let auth: ReturnType<typeof createNeonAuth> | undefined;
export function getAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret || secret.length < 32)
    throw new Error('Authentication is not configured.');
  auth ??= createNeonAuth({ baseUrl, cookies: { secret } });
  return auth;
}
export async function getAuthSession() {
  if (!process.env.NEON_AUTH_BASE_URL?.trim()) return null;
  try {
    return (await getAuth().getSession()).data;
  } catch {
    return null;
  }
}
export async function isAdminUser(userId: string): Promise<boolean> {
  return Boolean(
    await queryOne<{ id: string }>(
      'SELECT id FROM public.admin_users WHERE user_id = $1 AND is_active = true',
      [userId],
    ),
  );
}
