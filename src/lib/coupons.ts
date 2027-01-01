export interface Coupon {
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  min_order?: number
  max_uses?: number
  used_count: number
  is_active: boolean
  expires_at?: string
}

/**
 * Shared server/client coupon definitions.
 * Checkout always validates the code again on the server; browser state is
 * never trusted for a discount amount or an authoritative coupon object.
 */
export const DEFAULT_COUPONS: Coupon[] = [
  { code: 'BOOX10', discount_type: 'percentage', discount_value: 10, min_order: 500, is_active: true, used_count: 0 },
  { code: 'WELCOME', discount_type: 'fixed', discount_value: 100, min_order: 1000, is_active: true, used_count: 0 },
  { code: 'VIP20', discount_type: 'percentage', discount_value: 20, min_order: 2000, is_active: true, used_count: 0 },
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
