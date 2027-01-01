import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { CouponSettingsError, getStoreCoupons, replaceStoreCoupons } from '@/lib/coupon-settings'
import { fail, jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function GET() {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  try {
    const coupons = await getStoreCoupons()
    return NextResponse.json(coupons, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    if (error instanceof CouponSettingsError) return jsonError(error.message, error.statusCode)
    return fail(error)
  }
}

export async function PUT(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  try {
    const payload: unknown = await request.json()
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonError('بيانات الكوبونات غير صالحة.', 400)
    }

    const body = payload as Record<string, unknown>
    const coupons = await replaceStoreCoupons(body.coupons, access.user.id)
    return NextResponse.json(coupons, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    if (error instanceof CouponSettingsError) return jsonError(error.message, error.statusCode)
    return fail(error)
  }
}
