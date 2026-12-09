import { NextResponse } from 'next/server'

// Shared HTTP response helpers for API routes — one place for error
// responses so routes stay thin and consistent.

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'حدث خطأ غير متوقع'
}

/**
 * 500 (or the given status) from a caught error.
 *
 * SECURITY: the full error is logged server-side only. The client gets a
 * generic message for 5xx — pg error text names tables, columns and
 * constraints (e.g. `relation "admin_users" does not exist`), which must
 * never reach an attacker. 4xx messages are kept: they are app-generated
 * validation text, not database internals.
 */
export function fail(error: unknown, status = 500) {
  console.error('API error:', error)
  if (status >= 500) {
    return jsonError('حدث خطأ غير متوقع', status)
  }
  return jsonError(errorMessage(error), status)
}
