import { getAuth } from '@/lib/auth/server';
import type { NextRequest } from 'next/server';

// Proxies auth requests to the Managed Better Auth instance.
// The handler is built lazily per request (see lib/auth/server.ts) so the
// build never constructs auth without env vars.
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return getAuth().handler().GET(request, ctx);
}

export async function POST(
  request: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return getAuth().handler().POST(request, ctx);
}
