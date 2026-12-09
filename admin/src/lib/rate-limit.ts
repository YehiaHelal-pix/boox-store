import { query, queryOne } from '@/lib/db';

interface RateLimitResult { allowed: boolean }

/** A database outage denies the attempt so authentication always fails closed. */
export async function enforceRateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  try {
    const row = await queryOne<RateLimitResult>(
      `INSERT INTO public.rate_limit_buckets (key, count, reset_at)
       VALUES ($1, 1, now() + ($3::double precision * interval '1 millisecond'))
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN rate_limit_buckets.reset_at <= now() THEN 1 ELSE rate_limit_buckets.count + 1 END,
         reset_at = CASE WHEN rate_limit_buckets.reset_at <= now()
           THEN now() + ($3::double precision * interval '1 millisecond') ELSE rate_limit_buckets.reset_at END
       RETURNING (count <= $2) AS allowed`,
      [key, limit, windowMs],
    );
    try {
      await query('DELETE FROM public.rate_limit_buckets WHERE reset_at <= now()');
    } catch { /* Opportunistic cleanup must never affect a request. */ }
    return row?.allowed === true;
  } catch {
    return false;
  }
}

export function requestIp(request: Request): string {
  const realIp = request.headers.get('x-real-ip')?.trim() ?? '';
  if (realIp && /^[0-9a-fA-F:.]+$/.test(realIp)) return realIp;
  const forwardedIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  return forwardedIp && /^[0-9a-fA-F:.]+$/.test(forwardedIp) ? forwardedIp : 'unknown';
}
