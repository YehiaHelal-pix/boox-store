'use client'

import StoreImage from '@/components/StoreImage'
import Link from 'next/link'
import type { Product } from '@/types/database'
import { useCart } from '@/store/cart'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import { getStoreProductHref } from '@/lib/products'
import { getLocalProductImage } from '@/lib/local-product-images'

function pushToast(msg: string, type: 'success' | 'error' | 'warn' | 'info') {
  window.dispatchEvent(new CustomEvent('boox-toast', { detail: { msg, type } }))
}

function shownPrice(product: Product): number | null {
  if (product.condition !== 'new' || product.price_on_inquiry || product.price_hidden || product.price === null) return null
  return product.price
}

export default function ProductCard({ p }: { p: Product; index?: number }) {
  const addItem = useCart((state) => state.addItem)
  const en = useSiteLanguage() === 'en'
  const price = shownPrice(p)
  const unavailable = !p.in_stock || !p.is_available
  const productHref = getStoreProductHref(p)
  const image = getLocalProductImage(p) || p.image_url || p.images[0]

  return (
    <article className="boox-product-card" dir={en ? 'ltr' : 'rtl'}>
      <Link href={productHref} className="boox-product-link" aria-label={en ? `View ${p.name}` : `عرض ${p.name}`}>
        <div className="boox-product-image-wrap">
          {image ? (
            <StoreImage src={image} alt={p.name} width={560} height={560} sizes="(max-width: 700px) 90vw, (max-width: 1100px) 45vw, 30vw" className={`boox-product-image${unavailable ? ' is-unavailable' : ''}`} />
          ) : <span className={`boox-product-image-placeholder${unavailable ? ' is-unavailable' : ''}`} aria-hidden="true" />}
        </div>
        <div className="boox-product-copy">
          <h3>{p.name}</h3>
          <div className="boox-product-specs">
            {p.storage_size && <span>{p.storage_size}</span>}
            {p.condition && <span>{p.condition === 'new' ? (en ? 'New' : 'جديد') : (en ? 'Like new' : 'كسر زيرو')}</span>}
          </div>
          {price !== null ? <p className="boox-product-price">{price.toLocaleString(en ? 'en-US' : 'ar-EG')} {en ? 'EGP' : 'ج.م'}</p>
            : (p.condition !== 'new' || p.price_on_inquiry || p.price_hidden) && <p className="boox-product-quote">{en ? 'Request a quote' : 'اطلب عرض سعر'}</p>}
        </div>
      </Link>
      {!unavailable && price !== null && <button type="button" className="boox-product-action" onClick={() => { addItem(p); pushToast(en ? 'Added to cart' : 'تمت الإضافة للسلة', 'success') }}>{en ? 'Add to cart' : 'أضف إلى السلة'}</button>}
      {!unavailable && price === null && <Link className="boox-product-action" href={productHref}>{en ? 'Request a quote' : 'اطلب عرض سعر'}</Link>}
    </article>
  )
}
