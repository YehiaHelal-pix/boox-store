import { NextResponse } from 'next/server';
import { getAuth } from '@/lib/auth/server';
import { normalizeOtpEmail } from '@/lib/auth/otp';
import { query, queryOne } from '@/lib/db';
import { enforceRateLimit, requestIp } from '@/lib/rate-limit';
import { createHash } from 'node:crypto';
import type { VerifiedOtpRow } from '@/types/database';

export const dynamic = 'force-dynamic';
type AuthContext = { params: Promise<{ path: string[] }> };

async function forward(method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH', request: Request, context: AuthContext) {
  try {
    const { path } = await context.params;
    const purpose = path.length === 2 && path[1] === 'email'
      ? path[0] === 'sign-up' ? 'signup' : path[0] === 'sign-in' ? 'signin' : null
      : null;
    if (method === 'POST' && purpose) {
      let email: string | null = null;
      try {
        const body: unknown = await request.clone().json();
        if (body && typeof body === 'object' && !Array.isArray(body)) {
          const rawEmail = (body as Record<string, unknown>).email;
          if (typeof rawEmail === 'string') email = normalizeOtpEmail(rawEmail);
        }
      } catch { /* Unreadable bodies are counted by IP only and forwarded untouched. */ }
      const ip = requestIp(request);
      const identity = email ? `${ip}:email:${createHash('sha256').update(email).digest('hex')}` : `${ip}:email:unknown`;
      if (!(await enforceRateLimit(`auth:email:${identity}`, 10, 15 * 60_000))) {
        return NextResponse.json({ message: 'حاول مرة أخرى لاحقاً.' }, { status: 429 });
      }
      if (!email) {
        return NextResponse.json({ message: 'تحقق من رمز البريد الإلكتروني أولاً.' }, { status: 400 });
      }
      const marker = await queryOne<Pick<VerifiedOtpRow, 'id'>>(
        `SELECT id FROM public.verified_otps
         WHERE email = $1 AND purpose = $2 AND consumed_at IS NULL AND expires_at > now()
         ORDER BY created_at DESC, id DESC LIMIT 1`,
        [email, purpose],
      );
      if (!marker) {
        return NextResponse.json({ message: 'تحقق من رمز البريد الإلكتروني أولاً.' }, { status: 400 });
      }
      const consumed = await queryOne<{ id: string }>(
        `UPDATE public.verified_otps SET consumed_at = now()
         WHERE id = $1 AND consumed_at IS NULL AND expires_at > now()
         RETURNING id`,
        [marker.id],
      );
      if (!consumed) {
        return NextResponse.json({ message: 'تحقق من رمز البريد الإلكتروني أولاً.' }, { status: 400 });
      }
      await query(
        `DELETE FROM public.verified_otps
         WHERE email = $1 AND (consumed_at IS NOT NULL OR expires_at < now() - interval '24 hours')`,
        [email],
      );
    }
    return await getAuth().handler()[method](request, context);
  } catch (error) {
    console.error('Auth request forwarding failed:', error);
    return NextResponse.json({ message: 'خدمة تسجيل الدخول غير متاحة الآن.' }, { status: 503 });
  }
}

export const GET = (request: Request, context: AuthContext) => forward('GET', request, context);
export const POST = (request: Request, context: AuthContext) => forward('POST', request, context);
export const PUT = (request: Request, context: AuthContext) => forward('PUT', request, context);
export const DELETE = (request: Request, context: AuthContext) => forward('DELETE', request, context);
export const PATCH = (request: Request, context: AuthContext) => forward('PATCH', request, context);
