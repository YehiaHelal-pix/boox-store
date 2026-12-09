import { createNeonAuth } from '@neondatabase/auth/next/server';
import type { NeonAuth } from '@neondatabase/auth/next/server';

let auth: NeonAuth | undefined;

export function isAuthConfigured(): boolean {
  return Boolean(process.env.NEON_AUTH_BASE_URL?.trim()) &&
    (process.env.NEON_AUTH_COOKIE_SECRET?.length ?? 0) >= 32;
}

/** Lazily create the Managed Better Auth client after request-time config checks. */
export function getAuth(): NeonAuth {
  if (!isAuthConfigured()) {
    throw new Error('Neon Auth is not configured.');
  }
  auth ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
  });
  return auth;
}

export async function getAuthSession() {
  if (!isAuthConfigured()) return null;
  const { data } = await getAuth().getSession();
  return data;
}
