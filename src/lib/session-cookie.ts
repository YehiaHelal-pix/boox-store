import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

// Guest-session binding (hardening round 2, 2026-11-29).
//
// The session id is issued by the server and bound to a signed HttpOnly
// cookie (`boox_session` = "<id>.<hmac>"). The `session_id` in the POST
// body is NEVER trusted: only an id whose signature verifies against the
// server secret is used. A forged or foreign cookie fails verification
// and the caller transparently gets a fresh server-issued session — so one
// guest can no longer overwrite another guest's row by guessing its id.
//
// Secret: SESSION_COOKIE_SECRET (>= 32 chars) from the environment, read
// lazily like src/lib/db.ts so the build (no env vars) never breaks.
// When the secret is missing at runtime we fall back to a random
// per-process secret and warn server-side: cookies still verify within
// the process, but a serverless cold start invalidates old cookies and
// the guest gets a fresh session. Production MUST set
// SESSION_COOKIE_SECRET (see .env.example) for sessions to survive
// across instances.

export const SESSION_COOKIE_NAME = 'boox_session'

const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

let cachedSecret: string | null = null
let warnedMissingSecret = false

function getSessionSecret(): string {
  if (cachedSecret) {
    return cachedSecret
  }
  const configured = process.env.SESSION_COOKIE_SECRET?.trim() ?? ''
  if (configured.length >= 32) {
    cachedSecret = configured
    return cachedSecret
  }
  if (!warnedMissingSecret) {
    warnedMissingSecret = true
    console.warn(
      '[sessions] SESSION_COOKIE_SECRET is not set (or shorter than 32 chars); using an ephemeral per-process secret. Set it in production so guest sessions survive serverless cold starts.',
    )
  }
  cachedSecret = randomBytes(32).toString('hex')
  return cachedSecret
}

function signSessionId(sessionId: string): string {
  return createHmac('sha256', getSessionSecret()).update(sessionId).digest('hex')
}

/** "<id>.<hex signature>" — the Set-Cookie value. */
export function issueSessionCookieValue(sessionId: string): string {
  return `${sessionId}.${signSessionId(sessionId)}`
}

/** The verified session id from a cookie value, or null when absent/forged. */
export function verifySessionCookieValue(value: string | undefined | null): string | null {
  if (!value) {
    return null
  }
  const dot = value.lastIndexOf('.')
  if (dot <= 0) {
    return null
  }
  const sessionId = value.slice(0, dot)
  const signature = value.slice(dot + 1)
  if (!sessionId || !signature) {
    return null
  }
  const expected = signSessionId(sessionId)
  const signatureBuffer = Buffer.from(signature, 'utf8')
  const expectedBuffer = Buffer.from(expected, 'utf8')
  if (signatureBuffer.length !== expectedBuffer.length) {
    return null
  }
  return timingSafeEqual(signatureBuffer, expectedBuffer) ? sessionId : null
}

export function sessionCookieAttributes(): {
  httpOnly: boolean
  sameSite: 'lax'
  path: string
  maxAge: number
  secure: boolean
} {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === 'production',
  }
}
