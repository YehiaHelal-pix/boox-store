import type { NextRequest } from 'next/server';
import { getAuth } from '@/lib/auth/server';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ path: string[] }> };

async function rejectSignUp(context: Context) {
  const { path } = await context.params;
  return path[0] === 'sign-up'
    ? Response.json({ error: 'Not Found' }, { status: 404 })
    : null;
}

async function checkSignInLimit(request: NextRequest, context: Context) {
  const { path } = await context.params;
  if (!path.some((part) => part.toLowerCase().includes('sign-in'))) return null;
  let email = '';
  try {
    const body: unknown = await request.clone().json();
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      const value = (body as Record<string, unknown>).email;
      if (typeof value === 'string') email = value.trim().toLowerCase();
    }
  } catch { /* Invalid payloads still receive an IP-scoped limit. */ }
  const identity = `${requestIp(request)}:${email}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(identity));
  const key = `admin-sign-in:${Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
  // Allow 10 sign-in attempts per IP and email in each 15-minute window.
  return (await enforceRateLimit(key, 10, 15 * 60_000))
    ? null
    : Response.json({ error: 'محاولات كثيرة. حاول لاحقاً. Too many attempts. Try again later.' }, { status: 429 });
}

export async function GET(request: NextRequest, context: Context) {
  const rejected = await rejectSignUp(context);
  if (rejected) return rejected;
  return getAuth().handler().GET(request, context);
}
export async function POST(request: NextRequest, context: Context) {
  const rejected = await rejectSignUp(context);
  if (rejected) return rejected;
  const limited = await checkSignInLimit(request, context);
  if (limited) return limited;
  return getAuth().handler().POST(request, context);
}
