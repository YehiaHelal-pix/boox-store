import { jsonError } from './api-helpers'

// In-memory sliding-window rate limit, keyed by client IP + scope.
//
// SECURITY: the app had zero rate limiting anywhere — auth endpoints and
// every public write (leads, orders, uploads, support chat) could be
// flooded or brute-forced without resistance.
//
// LIMITS OF THIS APPROACH (stated plainly): the buckets live in process
// memory, so on serverless each instance enforces its own limit. That
// still stops casual abuse and single-instance floods; a shared limiter
// (Upstash Redis / Arcjet) is the stronger production option and is
// tracked as an open item. Fail-open: any internal error returns null
// (allow) — a limiter must never take the site down.

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const entries = forwarded?.split(',').map((entry) => entry.trim()).filter(Boolean)
  const trustedForwardedIp = entries?.at(-1)
  return trustedForwardedIp || request.headers.get('x-real-ip') || 'unknown'
}

function pruneExpiredBuckets(now: number): void {
  if (buckets.size <= 10000) return
  for (const [key, bucket] of buckets) {
    if (now >= bucket.resetAt) {
      buckets.delete(key)
    }
  }
}

/**
 * Returns a 429 response when the caller exceeded `limit` requests in
 * `windowMs`, or null when the request may proceed.
 */
export function rateLimit(
  request: Request,
  scope: string,
  limit: number,
  windowMs: number,
): ReturnType<typeof jsonError> | null {
  try {
    const now = Date.now()
    pruneExpiredBuckets(now)

    const key = `${scope}:${clientIp(request)}`
    const bucket = buckets.get(key)

    if (!bucket || now >= bucket.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs })
      return null
    }

    if (bucket.count >= limit) {
      return jsonError('طلبات كثيرة جداً — حاول مرة أخرى بعد دقيقة', 429)
    }

    bucket.count += 1
    return null
  } catch {
    return null
  }
}
