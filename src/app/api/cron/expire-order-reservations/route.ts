import { timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { expireUnpaidOrderReservations, OrderServiceError } from '@/lib/orders'
import { fail, jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function hasValidCronAuthorization(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) return false

  const authorization = request.headers.get('authorization') ?? ''
  const prefix = 'Bearer '
  if (!authorization.startsWith(prefix)) return false

  const provided = Buffer.from(authorization.slice(prefix.length), 'utf8')
  const expected = Buffer.from(secret, 'utf8')
  return provided.length === expected.length && timingSafeEqual(provided, expected)
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    return jsonError('مهمة تحرير المخزون غير مهيأة على الخادم.', 503)
  }
  if (!hasValidCronAuthorization(request)) {
    return jsonError('غير مصرح بتنفيذ المهمة.', 401)
  }

  const ttlMinutes = Number(process.env.ORDER_RESERVATION_TTL_MINUTES ?? '60')
  if (!Number.isSafeInteger(ttlMinutes) || ttlMinutes < 15 || ttlMinutes > 1440) {
    return jsonError('إعداد مدة حجز المخزون غير صالح.', 503)
  }

  try {
    const result = await expireUnpaidOrderReservations({ ttlMinutes, limit: 100 })
    return NextResponse.json(
      { ok: true, ...result },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    if (error instanceof OrderServiceError) {
      return jsonError(error.message, error.statusCode)
    }
    return fail(error)
  }
}
