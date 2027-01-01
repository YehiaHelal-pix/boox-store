'use client'

import { ArrowRight, Minus, Plus, ShoppingCart, Trash2, MapPin, Phone, User, Send, CheckCircle2, Truck, Store, Tag, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useCart } from '@/store/cart'
import { useCoupon } from '@/store/coupon'
import type { Coupon } from '@/lib/coupons'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

export default function CartDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { items, updateQty, removeItem, total, clear } = useCart()
  const [mounted, setMounted] = useState(false)

  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [createdOrderNumber, setCreatedOrderNumber] = useState('')
  const [checkoutIdempotencyKey, setCheckoutIdempotencyKey] = useState<string | null>(null)
  const [checkoutError, setCheckoutError] = useState('')
  const en = useSiteLanguage() === 'en'

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [wantsDelivery, setWantsDelivery] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [couponError, setCouponError] = useState('')
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([])
  const [couponsLoaded, setCouponsLoaded] = useState(false)
  const { appliedCoupon, applyCoupon, removeCoupon, getDiscount } = useCoupon()

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const controller = new AbortController()
    setCouponsLoaded(false)

    fetch('/api/coupons', { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'تعذر تحميل أكواد الخصم')
        if (!Array.isArray(data)) throw new Error('قائمة أكواد الخصم غير صالحة')
        return data as Coupon[]
      })
      .then((data) => {
        if (!controller.signal.aborted) setAvailableCoupons(data)
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setAvailableCoupons([])
          setCouponError(error instanceof Error ? error.message : 'تعذر تحميل أكواد الخصم')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setCouponsLoaded(true)
      })

    return () => controller.abort()
  }, [isOpen])

  useEffect(() => {
    if (!couponsLoaded || !appliedCoupon) return
    const currentCoupon = availableCoupons.find((coupon) => coupon.code === appliedCoupon.code)
    if (!currentCoupon) {
      removeCoupon()
      setCouponError(en ? 'This coupon is no longer available' : 'لم يعد كود الخصم متاحًا')
      return
    }
    applyCoupon(currentCoupon)
  }, [couponsLoaded, availableCoupons, appliedCoupon?.code, applyCoupon, removeCoupon, en])

  if (!isOpen) return null

  const totalPrice = total()

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !phone) return
    if (wantsDelivery && !address) return

    setIsSubmitting(true)
    setCheckoutError('')
    const idempotencyKey = checkoutIdempotencyKey ?? crypto.randomUUID()
    if (!checkoutIdempotencyKey) setCheckoutIdempotencyKey(idempotencyKey)

    try {
      const payload = {
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        customer_address: wantsDelivery ? address.trim() : 'استلام من المحل',
        items: items.map((item) => ({ product_id: item.id, quantity: item.quantity })),
        coupon_code: appliedCoupon?.code ?? null,
        idempotency_key: idempotencyKey,
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json() as { order_number?: string; error?: string }
      if (!response.ok || !result.order_number) {
        throw new Error(result.error || 'تعذّر تسجيل الطلب. حاول مرة أخرى.')
      }

      setCreatedOrderNumber(result.order_number)
      setIsSuccess(true)
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'تعذّر تسجيل الطلب. حاول مرة أخرى.')
    } finally {
      setIsSubmitting(false)
    }
  }
  return (
    <div className="fixed inset-0 z-50 flex justify-end" dir={en ? 'ltr' : 'rtl'}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity cursor-pointer animate-in fade-in" onClick={onClose} />

      <div className="cart-drawer relative flex h-full w-[90vw] flex-col border-r md:border-r-0 md:border-l border-white/10 bg-[#070714]/80 backdrop-blur-2xl shadow-2xl animate-in slide-in-from-left duration-300 md:w-[450px]" style={{ backdropFilter: 'blur(30px) saturate(180%)' }}>
        <div className="flex h-[var(--navbar-h)] items-center justify-between border-b border-[var(--glass-border)] bg-[var(--glass)] p-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <ShoppingCart className="text-[var(--neon-cyan)]" />
            <span>{isCheckingOut ? (en ? 'Checkout' : 'إتمام الطلب') : (en ? 'Cart' : 'سلة المشتريات')}</span>
          </h2>
          <button onClick={() => {
            if (isCheckingOut && !isSuccess) {
              setIsCheckingOut(false)
              setCheckoutIdempotencyKey(null)
              setCheckoutError('')
            }
            else onClose()
          }} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/5 bg-white/5 p-2 transition-all hover:bg-white/10">
            <ArrowRight size={20} />
          </button>
        </div>

        <div className="scrollbar-hide flex flex-grow flex-col gap-4 overflow-y-auto p-4">
          {isSuccess ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <CheckCircle2 size={56} className="text-[#F5F5F7]" />
              <h3 className="text-2xl font-bold">{en ? 'Order created' : 'تم تسجيل الطلب'}</h3>
              <p className="text-gray-400">{en ? 'Order number:' : 'رقم الطلب:'} <strong dir="ltr">{createdOrderNumber}</strong></p>
              <Link href={`/payment/${createdOrderNumber}`} onClick={() => { clear(); removeCoupon(); onClose() }} className="boox-primary-action">{en ? 'Submit transfer receipt' : 'إرسال إثبات التحويل'}</Link>
              <p className="text-sm text-gray-400">{en ? 'Payment remains unconfirmed until the store reviews it.' : 'يظل الدفع غير مؤكد حتى تراجعه إدارة المتجر.'}</p>
            </div>
          ) : !mounted || items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-6 opacity-70">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border border-[var(--glass-border)] bg-[var(--glass)]">
                <ShoppingCart size={40} className="text-[var(--glass-border)]" />
              </div>
              <p className="text-lg text-[var(--text-dim)]">{en ? 'Your cart is empty' : 'السلة فاضية حاليًا'}</p>
            </div>
          ) : isCheckingOut ? (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="flex flex-col gap-5 animate-in slide-in-from-bottom-4 duration-300">
              <div className="rounded-2xl border border-[var(--neon-cyan)]/20 bg-[var(--neon-cyan)]/5 p-4 mb-2">
                <p className="text-sm font-medium text-[var(--neon-cyan)] text-center">
                  {en ? 'Enter your details to create the order.' : 'يرجى تعبئة البيانات لتسجيل طلبك'}
                </p>
              </div>
              {checkoutError && <p role="alert" className="text-sm text-amber-200">{checkoutError}</p>}

              <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-gray-400 flex items-center gap-2">
                  <User size={16} className="text-[var(--neon-cyan)]" />
                  {en ? 'Full name' : 'الاسم بالكامل'}
                </label>
                <input 
                  type="text" 
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white placeholder-gray-500 outline-none transition-all focus:border-[var(--neon-cyan)] focus:bg-[var(--neon-cyan)]/5" 
                  placeholder={en ? 'Your name' : 'مثال: أحمد محمد'}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-gray-400 flex items-center gap-2">
                  <Phone size={16} className="text-[var(--neon-cyan)]" />
                  {en ? 'Phone number' : 'رقم الهاتف'}
                </label>
                <input 
                  type="tel" 
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white placeholder-gray-500 outline-none transition-all focus:border-[var(--neon-cyan)] focus:bg-[var(--neon-cyan)]/5 text-left" 
                  placeholder="01xxxxxxxxx"
                  dir="ltr"
                />
              </div>

              {/* Delivery Toggle */}
              <div className="flex flex-col gap-3">
                <label className="text-sm font-bold text-gray-400">{en ? 'Delivery method' : 'طريقة الاستلام'}</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => { setWantsDelivery(false); setAddress('') }}
                    className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                      !wantsDelivery
                        ? 'border-[var(--neon-cyan)] bg-[var(--neon-cyan)]/10 shadow-[0_0_16px_rgba(34,211,238,0.15)]'
                        : 'border-white/10 bg-white/[0.02] hover:bg-white/5'
                    }`}
                  >
                    <Store size={24} className={!wantsDelivery ? 'text-[var(--neon-cyan)]' : 'text-gray-500'} />
                    <span className={`text-sm font-bold ${!wantsDelivery ? 'text-[var(--neon-cyan)]' : 'text-gray-400'}`}>{en ? 'Store pickup' : 'استلام من المحل'}</span>
                    <span className="text-[11px] text-gray-500">{en ? 'Pick up your order from the store' : 'استلم طلبك من المتجر'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWantsDelivery(true)}
                    className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                      wantsDelivery
                        ? 'border-[var(--neon-cyan)] bg-[var(--neon-cyan)]/10 shadow-[0_0_16px_rgba(34,211,238,0.15)]'
                        : 'border-white/10 bg-white/[0.02] hover:bg-white/5'
                    }`}
                  >
                    <Truck size={24} className={wantsDelivery ? 'text-[var(--neon-cyan)]' : 'text-gray-500'} />
                    <span className={`text-sm font-bold ${wantsDelivery ? 'text-[var(--neon-cyan)]' : 'text-gray-400'}`}>{en ? 'Home delivery' : 'توصيل للمنزل'}</span>
                    <span className="text-[11px] text-gray-500">{en ? 'Delivery to your address' : 'التوصيل إلى عنوانك'}</span>
                  </button>
                </div>
              </div>

              {/* Address - only if delivery */}
              {wantsDelivery && (
                <div className="flex flex-col gap-2 animate-in slide-in-from-top-2 duration-300">
                  <label className="text-sm font-bold text-gray-400 flex items-center gap-2">
                    <MapPin size={16} className="text-[var(--neon-cyan)]" />
                    {en ? 'Address or map link' : 'العنوان أو رابط الخريطة'}
                  </label>
                  <textarea 
                    required
                    rows={3}
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-white placeholder-gray-500 outline-none transition-all focus:border-[var(--neon-cyan)] focus:bg-[var(--neon-cyan)]/5 leading-relaxed" 
                    placeholder={en ? 'Enter your address or paste a map link...' : 'اكتب العنوان بالتفصيل أو الصق رابط الخرائط...'}
                  />
                </div>
              )}
            </form>
          ) : (
            items.map((item) => (
              <div key={item.id} className="group relative flex gap-4 overflow-hidden rounded-[var(--radius)] border border-[var(--glass-border)] bg-[var(--glass)] p-3">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-black/20">
                  {item.images && item.images.length > 0 ? (
                    <Image src={item.images[0]} alt={item.name} fill sizes="96px" className="object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-gray-500">{en ? 'No image' : 'لا توجد صورة'}</div>
                  )}
                </div>

                <div className="flex flex-grow flex-col justify-between py-1">
                  <div className="flex items-start justify-between gap-2 pr-1">
                    <h3 className="line-clamp-2 text-sm font-bold leading-snug">{item.name}</h3>
                    <button onClick={() => removeItem(item.id)} className="rounded p-1.5 text-[var(--text-muted)] transition-colors hover:bg-white/5 hover:text-white" title={en ? 'Remove' : 'إزالة'} aria-label={en ? 'Remove item' : 'حذف المنتج'}>
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="mt-2 flex items-end justify-between">
                    <span className="font-black text-[#FF3B30]">{(item.price ?? 0).toLocaleString(en ? 'en-US' : 'ar-EG')} {en ? 'EGP' : 'ج'}</span>
                    <div className="flex shrink-0 items-center gap-3 rounded-lg border border-[var(--glass-border)] bg-[var(--bg)] p-1">
                      <button onClick={() => updateQty(item.id, item.quantity - 1)} className="flex min-w-[30px] items-center justify-center rounded-md p-1.5 transition-colors hover:bg-white/5 hover:text-[var(--neon-cyan)]">
                        <Minus size={14} />
                      </button>
                      <span className="w-4 text-center text-sm font-bold">{item.quantity}</span>
                      <button onClick={() => updateQty(item.id, item.quantity + 1)} className="flex min-w-[30px] items-center justify-center rounded-md p-1.5 transition-colors hover:bg-white/5 hover:text-[var(--neon-cyan)]">
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {mounted && items.length > 0 && !isSuccess ? (
          <div className="relative z-20 border-t border-[var(--glass-border)] bg-[var(--glass)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-xl shadow-[0_-10px_20px_rgba(0,0,0,0.2)]">
            {/* Coupon Input */}
            {!isCheckingOut && (
              <div className="mb-4">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2.5" style={{ animation: 'fadeInScale 0.3s ease both' }}>
                    <div className="flex items-center gap-2">
                      <Tag size={14} className="text-emerald-400" />
                      <span className="text-xs font-bold text-emerald-400">{appliedCoupon.code}</span>
                      <span className="text-xs text-emerald-300/70">-{appliedCoupon.discount_type === 'percentage' ? `${appliedCoupon.discount_value}%` : `${appliedCoupon.discount_value} ج`}</span>
                    </div>
                    <button onClick={() => removeCoupon()} className="text-gray-400 hover:text-white transition" aria-label={en ? 'Remove coupon' : 'إزالة كود الخصم'}><X size={14} /></button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponError('') }}
                      placeholder={en ? 'Discount code' : 'كود الخصم'}
                      className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-[var(--neon-cyan)]"
                      dir="ltr"
                    />
                    <button
                      onClick={() => {
                        if (!couponsLoaded) { setCouponError(en ? 'Loading coupons...' : 'جارٍ تحميل أكواد الخصم...'); return }
                        const found = availableCoupons.find((coupon) => coupon.code === couponCode)
                        if (!found) { setCouponError(en ? 'Invalid or expired code' : 'الكود غير صحيح أو منتهي الصلاحية'); return }
                        if (totalPrice < found.min_order) { setCouponError(en ? `Minimum order ${found.min_order} EGP` : `الحد الأدنى ${found.min_order} ج`); return }
                        applyCoupon(found); setCouponCode(''); setCouponError('')
                      }}
                      disabled={!couponsLoaded}
                      className="rounded-xl bg-[var(--neon-cyan)]/10 border border-[var(--neon-cyan)]/20 px-4 text-xs font-bold text-[var(--neon-cyan)] hover:bg-[var(--neon-cyan)]/20 transition disabled:opacity-40"
                    >{en ? 'Apply' : 'تطبيق'}</button>
                  </div>
                )}
                {couponError && <p className="text-xs text-[var(--text-muted)] mt-1 pr-1">{couponError}</p>}
              </div>
            )}

            {/* Price Summary */}
            <div className="mb-4 space-y-2 px-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-dim)]">{en ? 'Subtotal' : 'المجموع'}</span>
                <span className="text-[#FF3B30] font-bold">{totalPrice.toLocaleString(en ? 'en-US' : 'ar-EG')} {en ? 'EGP' : 'ج'}</span>
              </div>
              {appliedCoupon && (
                <div className="flex items-center justify-between text-sm" style={{ animation: 'fadeInScale 0.3s ease both' }}>
                  <span className="text-[var(--text-dim)]">{en ? `Discount (${appliedCoupon.code})` : `الخصم (${appliedCoupon.code})`}</span>
                  <span className="text-[var(--text-dim)] font-bold">-{getDiscount(totalPrice).toLocaleString(en ? 'en-US' : 'ar-EG')} {en ? 'EGP' : 'ج'}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-lg pt-2 border-t border-white/5">
                <span className="font-medium text-[var(--text-dim)]">{en ? 'Total' : 'الإجمالي'}</span>
                <span className="text-2xl font-black text-white">
                  <span className="text-[#FF3B30]">{(totalPrice - getDiscount(totalPrice)).toLocaleString(en ? 'en-US' : 'ar-EG')}</span> <span className="text-sm text-[var(--text-muted)]">{en ? 'EGP' : 'جنيه'}</span>
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {isCheckingOut ? (
                <button 
                  type="submit" 
                  form="checkout-form"
                  disabled={isSubmitting}
                  className="flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--neon-cyan)] py-4 text-lg font-bold text-black transition-all hover:scale-[1.02] hover:opacity-90 hover:shadow-[0_0_20px_rgba(34,211,238,0.5)] disabled:opacity-50"
                >
                  {isSubmitting ? (en ? 'Creating order...' : 'جاري تسجيل الطلب...') : (
                    <>
                      <Send size={20} className="mr-2" />
                      {en ? 'Create order' : 'تأكيد الطلب'}
                    </>
                  )}
                </button>
              ) : (
                <button 
                  onClick={() => setIsCheckingOut(true)} 
                  className="flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--neon)] py-4 text-lg font-bold text-white transition-all hover:scale-[1.02] hover:opacity-90 hover:shadow-[0_0_20px_rgba(99,102,241,0.5)]"
                >
                  {en ? 'Continue to checkout' : 'إتمام الشراء'}
                </button>
              )}

              {!isCheckingOut && (
                <button
                  onClick={() => {
                    clear()
                    onClose()
                  }}
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-bold text-gray-200 transition hover:bg-white/10"
                >
                  {en ? 'Clear cart' : 'تفريغ السلة'}
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
