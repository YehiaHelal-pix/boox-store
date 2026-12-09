import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { fail } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import {
  SESSION_COOKIE_NAME,
  issueSessionCookieValue,
  sessionCookieAttributes,
  verifySessionCookieValue,
} from '@/lib/session-cookie'
import type { CustomerSession } from '@/types/database'

export const dynamic = 'force-dynamic'

const MAX_STRING_LENGTH = 200
const MAX_ARRAY_ITEMS = 200

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }
  const out: string[] = []
  for (const item of value) {
    if (typeof item === 'string' && item.length > 0 && item.length <= MAX_STRING_LENGTH) {
      out.push(item)
      if (out.length >= MAX_ARRAY_ITEMS) {
        break
      }
    }
  }
  return out
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_STRING_LENGTH
    ? value
    : null
}

// Guest-session sync (useCustomer). The browser cannot use pg, so the hook
// posts here instead of upserting the table directly.
//
// SECURITY (hardening round 2): the session id is server-issued and bound
// to a signed HttpOnly cookie. The `session_id` in the request body is
// untrusted and ignored — a caller who guesses another guest's id gets a
// fresh session of their own instead of overwriting that guest's row.
export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'customer-sessions', 30, 60_000)
  if (limited) {
    return limited
  }

  try {
    const body: unknown = await request.json()
    const input =
      body !== null && typeof body === 'object' && !Array.isArray(body)
        ? (body as Record<string, unknown>)
        : {}

    // Identity comes from the signed cookie, never from the body.
    const cookieSessionId = verifySessionCookieValue(
      request.cookies.get(SESSION_COOKIE_NAME)?.value,
    )
    const sessionId = cookieSessionId ?? randomUUID()
    const isNewSession = cookieSessionId === null

    const data = await queryOne<CustomerSession>(
      `INSERT INTO public.customer_sessions
         (session_id, name, phone, viewed_products, favorite_ids, last_seen)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (session_id) DO UPDATE SET
         name = EXCLUDED.name,
         phone = EXCLUDED.phone,
         viewed_products = EXCLUDED.viewed_products,
         favorite_ids = EXCLUDED.favorite_ids,
         last_seen = EXCLUDED.last_seen
       RETURNING *`,
      [
        sessionId,
        asNullableString(input.name),
        asNullableString(input.phone),
        asStringArray(input.viewed_products),
        asStringArray(input.favorite_ids),
      ],
    )

    const response = NextResponse.json(data ?? { ok: true, session_id: sessionId })
    if (isNewSession) {
      response.cookies.set(
        SESSION_COOKIE_NAME,
        issueSessionCookieValue(sessionId),
        sessionCookieAttributes(),
      )
    }
    return response
  } catch (error) {
    return fail(error)
  }
}
