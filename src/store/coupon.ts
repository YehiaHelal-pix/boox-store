import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_COUPONS, type Coupon } from '@/lib/coupons'

export { DEFAULT_COUPONS }
export type { Coupon }

interface CouponStore {
  appliedCoupon: Coupon | null
  applyCoupon: (coupon: Coupon) => void
  removeCoupon: () => void
  getDiscount: (total: number) => number
}

export const useCoupon = create<CouponStore>()(
  persist(
    (set, get) => ({
      appliedCoupon: null,
      applyCoupon: (coupon) => set({ appliedCoupon: coupon }),
      removeCoupon: () => set({ appliedCoupon: null }),
      getDiscount: (total) => {
        const coupon = get().appliedCoupon
        if (!coupon) return 0
        if (coupon.min_order && total < coupon.min_order) return 0
        if (coupon.discount_type === 'percentage') {
          return Math.round(total * (coupon.discount_value / 100))
        }
        return Math.min(coupon.discount_value, total)
      }
    }),
    { name: 'boox-coupon', version: 1 }
  )
)

