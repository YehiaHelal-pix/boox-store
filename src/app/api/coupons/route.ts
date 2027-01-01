import { NextResponse } from 'next/server'
import { getPublicStoreCoupons } from '@/lib/coupon-settings'
import { fail } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const coupons = await getPublicStoreCoupons()
    return NextResponse.json(coupons, {
      headers: { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=60' },
    })
  } catch (error) {
    return fail(error)
  }
}
