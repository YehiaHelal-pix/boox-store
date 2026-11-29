import { createNeonAuth } from '@neondatabase/auth/next/server';
import type { NeonAuth } from '@neondatabase/auth/next/server';

// Managed Better Auth (Neon) — server instance.
//
// Created LAZILY on first use, never at import time: createNeonAuth throws
// when the cookie secret is missing/short, and the build runs with no env
// vars set. A request without the env configured fails at request time,
// never at build time.
let authInstance: NeonAuth | null = null;

export function isAuthConfigured(): boolean {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim()
  const secret = process.env.NEON_AUTH_COOKIE_SECRET ?? ''
  return Boolean(baseUrl) && secret.length >= 32
}

export function getAuth(): NeonAuth {
  if (!authInstance) {
    authInstance = createNeonAuth({
      baseUrl: process.env.NEON_AUTH_BASE_URL!,
      cookies: {
        secret: process.env.NEON_AUTH_COOKIE_SECRET!,
      },
    });
  }
  return authInstance;
}

// The signed-in admin's session, or null. Reads the session cookie via
// next/headers (server components, route handlers, middleware).
// Fail-soft when auth is not configured (e.g. during `next build`, which
// runs with no env vars): treat the visitor as unauthenticated instead of
// throwing, so auth-gated pages prerender as dynamic + redirect.
export async function getSession() {
  if (!isAuthConfigured()) {
    return null
  }

  const { data: session } = await getAuth().getSession();
  return session;
}
