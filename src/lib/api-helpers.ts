import { NextResponse } from 'next/server'

// Shared HTTP response helpers for API routes — one place for error
// responses so routes stay thin and consistent.

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'حدث خطأ غير متوقع'
}

/** 500 (or the given status) from a caught error, with the Arabic fallback. */
export function fail(error: unknown, status = 500) {
  return jsonError(errorMessage(error), status)
}
