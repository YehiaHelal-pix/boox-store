'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  IoCheckmarkCircle,
  IoFlashOutline,
  IoHardwareChipOutline,
  IoBatteryFullOutline,
  IoCartOutline,
} from 'react-icons/io5'
import type { Product } from '@/types/database'
import { useCart } from '@/store/cart'

function formatPrice(price: number | string | null | undefined): string {
  if (price === null || price === undefined) return ''
  const num = typeof price === 'string' ? parseFloat(price) : price
  if (isNaN(num)) return ''
  return num.toLocaleString('ar-EG')
}

function pushToast(msg: string, type: 'success' | 'error' | 'warn' | 'info') {
  window.dispatchEvent(new CustomEvent('boox-toast', { detail: { msg, type } }))
}

export default function ProductCardV2({ product }: { product: Product }) {
  const addItem = useCart((state) => state.addItem)
  const [imageFailed, setImageFailed] = useState(false)

  const discount =
    product.original_price && product.price && product.original_price > product.price
      ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
      : 0

  const hasImage = Boolean(product.image_url) && !imageFailed

  return (
    <Link href={`/products/${product.slug}`}>
      <div className="product-card group relative rounded-3xl overflow-hidden flex flex-col cursor-pointer">

        {/* Image area */}
        <div className="relative h-52 sm:h-60 md:h-64 flex items-center justify-center overflow-hidden bg-[#f5f5f7] rounded-[22px] m-3 border border-white/[0.08] shadow-[inset_0_2px_8px_rgba(0,0,0,0.06)]">
          {/* Subtle Stage Lighting */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-transparent pointer-events-none" />
          
          {/* Top badges */}
          <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 items-start">
            {discount > 0 && (
              <span className="bg-white/10 text-white/80 font-semibold text-xs px-2.5 py-1 rounded-lg">
                خصم {discount}%
              </span>
            )}
          </div>

          <div className="relative z-10 h-full w-full flex items-center justify-center p-4 sm:p-5">
            {hasImage ? (
              <img
                src={product.image_url ?? ''}
                alt={product.name}
                loading="lazy"
                decoding="async"
                onError={() => setImageFailed(true)}
                className="max-h-full max-w-full object-contain drop-shadow-[0_15px_25px_rgba(0,0,0,0.12)] transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                style={{ mixBlendMode: 'multiply' }}
                draggable={false}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#777b85]" aria-label="لا توجد صورة متاحة">
                <svg viewBox="0 0 96 96" width="64" height="64" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="27" y="8" width="42" height="80" rx="9" />
                  <path d="M40 16h16M43 79h10" strokeLinecap="round" />
                </svg>
              </div>
            )}
          </div>
        </div>


        {/* Content */}
        <div className="px-6 pb-6 pt-2 flex flex-col gap-4 relative z-10">
          <div>
            <h3 className="text-xl font-bold text-white tracking-tight product-title-glow line-clamp-1">
              {product.name}
            </h3>
            {/* Specs */}
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              {product.storage_size && (
                <span className="spec-chip">
                  <IoHardwareChipOutline className="w-3.5 h-3.5" />
                  {product.storage_size}
                </span>
              )}
              {typeof product.battery_health === 'number' && (
                <span className="spec-chip">
                  <IoBatteryFullOutline className="w-3.5 h-3.5 text-emerald-400" />
                  بطارية {product.battery_health}%
                </span>
              )}
            </div>
          </div>

          <div className="flex items-baseline gap-3">
            {product.price !== null && product.price !== undefined ? (
              <>
                <span className="text-2xl font-extrabold price-neon tracking-tight">
                  {formatPrice(product.price)}{' '}
                  <span className="text-base font-semibold opacity-80">ج.م</span>
                </span>
                {product.original_price && product.original_price > product.price && (
                  <span className="text-sm text-white/35 line-through">
                    {formatPrice(product.original_price)} ج.م
                  </span>
                )}
              </>
            ) : (
              <span className="text-lg font-bold price-neon">السعر عند الطلب</span>
            )}
          </div>

          <button
            type="button"
            className="cta-glossy mt-1 w-full h-11 rounded-2xl text-sm"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              if (!product.in_stock) return
              addItem(product)
              pushToast('تمت الإضافة للسلة ✓', 'success')
            }}
          >
            <IoCartOutline className="w-4 h-4" />
            أضف للسلة
          </button>
        </div>
      </div>
    </Link>
  )
}
