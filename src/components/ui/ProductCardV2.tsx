'use client'

import Link from 'next/link'
import {
  IoCheckmarkCircle,
  IoFlashOutline,
  IoHardwareChipOutline,
  IoBatteryFullOutline,
  IoCartOutline,
} from 'react-icons/io5'
import type { Product } from '@/types/database'
import { useCart } from '@/store/cart'
import StoreImage from '@/components/StoreImage'
import { getStoreProductHref, shownPrice } from '@/lib/products'
import { isModelCatalogProduct } from '@/lib/model-catalog'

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

  const publicPrice = shownPrice(product)
  const discount =
    publicPrice !== null && product.original_price && product.original_price > publicPrice
      ? Math.round(((product.original_price - publicPrice) / product.original_price) * 100)
      : 0

  const imgSrc = product.image_url || '/placeholder-phone.png'
  const href = getStoreProductHref(product)
  const quoteOnly = publicPrice === null

  return (
    <div>
      <div className="product-card group relative rounded-3xl overflow-hidden flex flex-col cursor-pointer">

        <Link href={href} className="v3-card-link" aria-label={product.name}>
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
            <StoreImage
              src={imgSrc}
              alt={product.name}
              width={640}
              height={640}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="max-h-full max-w-full object-contain drop-shadow-[0_15px_25px_rgba(0,0,0,0.12)]"
            />
          </div>
        </div>


        </Link>
        {/* Content */}
        <div className="px-6 pb-6 pt-2 flex flex-col gap-4 relative z-10">
          <div>
            <Link href={href}><h3 className="text-xl font-bold text-white tracking-tight product-title-glow line-clamp-1">
              {product.name}
            </h3></Link>
            {/* Specs */}
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              {!isModelCatalogProduct(product) && product.storage_size && (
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
            {publicPrice !== null ? (
              <>
                <span className="text-2xl font-extrabold price-neon tracking-tight">
                  {formatPrice(publicPrice)}{' '}
                  <span className="text-base font-semibold opacity-80">ج.م</span>
                </span>
                {product.original_price && product.original_price > publicPrice && (
                  <span className="text-sm text-white/35 line-through">
                    {formatPrice(product.original_price)} ج.م
                  </span>
                )}
              </>
            ) : (
              <span className="text-lg font-bold price-neon">اطلب عرض سعر</span>
            )}
          </div>

          {quoteOnly ? (
            <Link href={href} className="cta-glossy mt-1 w-full h-11 rounded-2xl text-sm flex items-center justify-center">
              اطلب عرض سعر
            </Link>
          ) : (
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
          )}
        </div>
      </div>
    </div>
  )
}
