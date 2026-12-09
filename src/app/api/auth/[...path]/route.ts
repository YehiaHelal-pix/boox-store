import { getAuth } from '@/lib/auth/server';
import { NextResponse, type NextRequest } from 'next/server';

// Proxies auth requests to the Managed Better Auth instance.
// The handler is built lazily per request (see lib/auth/server.ts) so the
// build never constructs auth without env vars.
//
// SECURITY: bare sign-up is blocked here. Anyone could otherwise create
// an auth user without an admin_users row (and without the register
// flow's shop + seed + link steps). Admin creation goes through the
// gated POST /api/auth/register only (server-side signUp, not this proxy).
const BLOCKED_AUTH_PATHS = new Set(['sign-up']);

function isBlockedAuthPath(path: string[]): boolean {
  return path.length > 0 && BLOCKED_AUTH_PATHS.has(path[0]!);
}

export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  if (isBlockedAuthPath((await ctx.params).path)) {
    return NextResponse.json({ error: 'التسجيل مغلق — تواصل مع مالك المتجر' }, { status: 403 });
  }
  return getAuth().handler().GET(request, ctx);
}

export async function POST(
  request: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  if (isBlockedAuthPath((await ctx.params).path)) {
    return NextResponse.json({ error: 'التسجيل مغلق — تواصل مع مالك المتجر' }, { status: 403 });
  }
  return getAuth().handler().POST(request, ctx);
}
