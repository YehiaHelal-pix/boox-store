export interface Coupon {
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  min_order: number
  max_uses: number | null
  used_count: number
  is_active: boolean
  expires_at: string | null
}

export interface PublicCoupon {
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  min_order: number
}

export const DEFAULT_COUPONS: Coupon[] = [
  { code: 'BOOX10', discount_type: 'percentage', discount_value: 10, min_order: 500, max_uses: null, is_active: true, used_count: 0, expires_at: null },
  { code: 'WELCOME', discount_type: 'fixed', discount_value: 100, min_order: 1000, max_uses: null, is_active: true, used_count: 0, expires_at: null },
  { code: 'VIP20', discount_type: 'percentage', discount_value: 20, min_order: 2000, max_uses: null, is_active: true, used_count: 0, expires_at: null },
]

export function calculateCouponDiscountCents(coupon: Coupon, subtotalCents: number): number {
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents < 0) {
    throw new Error('Invalid subtotal')
  }

  if (coupon.discount_type === 'percentage') {
    return Math.min(subtotalCents, Math.max(0, Math.round(subtotalCents * (coupon.discount_value / 100))))
  }

  return Math.min(subtotalCents, Math.max(0, Math.round(coupon.discount_value * 100)))
}

export function isCouponCurrentlyUsable(coupon: Coupon, now = Date.now()): boolean {
  if (!coupon.is_active) return false
  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) return false
  if (coupon.expires_at) {
    const expiresAt = Date.parse(coupon.expires_at)
    if (!Number.isFinite(expiresAt) || expiresAt <= now) return false
  }
  return true
}
