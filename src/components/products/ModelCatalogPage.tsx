'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import StoreImage from '@/components/StoreImage'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import { isStaticModelProduct, type ModelCatalogEntry } from '@/lib/model-catalog'
import { modelLabelMatches } from '@/lib/search-text'
import { shownPrice } from '@/lib/products'
import { buildWhatsAppUrl, getStoreProductHref } from '@/lib/products'
import type { Product } from '@/types/database'

// Model page for every catalog model: all kept photos grouped by their
// real colour, quote-only (no invented price/stock), plus any real DB
// variants the owner has listed for this model.
export default function ModelCatalogPage({ entry }: { entry: ModelCatalogEntry }) {
  const english = useSiteLanguage() === 'en'
  const [colorId, setColorId] = useState<string>('all')
  const [variants, setVariants] = useState<Product[]>([])

  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/products?category=iphone&search=${encodeURIComponent(entry.name)}`, { cache: 'no-store', signal: controller.signal })
      .then(async (response) => (response.ok ? (await response.json()) as Product[] : []))
      .then((products) => {
        if (controller.signal.aborted || !Array.isArray(products)) return
        // Real DB rows for this model — including the seeded model row
        // once the owner prices it — never the static entry itself.
        setVariants(products.filter((product) => !isStaticModelProduct(product) && (modelLabelMatches(product.model, entry.name) || modelLabelMatches(product.name, entry.name))))
      })
      .catch(() => undefined)
    return () => controller.abort()
  }, [entry.name])

  const photos = useMemo(
    () => entry.colors
      .filter((color) => colorId === 'all' || color.id === colorId)
      .flatMap((color) => color.images.map((image) => ({ ...image, color }))),
    [entry, colorId],
  )
  const totalPhotos = entry.colors.reduce((sum, color) => sum + color.images.length, 0)
  const quoteUrl = buildWhatsAppUrl({ name: entry.name, model: entry.name, price_on_inquiry: true })

  return (
    <main className="boox-model-page" dir={english ? 'ltr' : 'rtl'}>
      <div className="boox-model-head">
        <div>
          <h1>{entry.name}</h1>
          {totalPhotos > 0 && (
            <p>
              {english
                ? `${totalPhotos} photos${entry.colors.filter((c) => c.id !== 'multi' && c.id !== 'uncertain').length > 0 ? ` · ${entry.colors.filter((c) => c.id !== 'multi' && c.id !== 'uncertain').length} colours` : ''}`
                : `${totalPhotos} صورة${entry.colors.filter((c) => c.id !== 'multi' && c.id !== 'uncertain').length > 0 ? ` · ${entry.colors.filter((c) => c.id !== 'multi' && c.id !== 'uncertain').length} لون` : ''}`}
            </p>
          )}
        </div>
        <div className="boox-model-actions">
          <a className="boox-model-quote" href={quoteUrl} target="_blank" rel="noreferrer">
            <MessageCircle size={17} aria-hidden="true" />
            {english ? 'Request a quote' : 'اطلب عرض سعر'}
          </a>
          <Link className="boox-model-back" href="/products">{english ? 'All devices' : 'كل الأجهزة'}</Link>
        </div>
      </div>

      {entry.colors.length > 1 && (
        <div className="boox-model-colors" role="group" aria-label={english ? 'Filter by colour' : 'تصفية حسب اللون'}>
          <button type="button" aria-pressed={colorId === 'all'} onClick={() => setColorId('all')}>
            {english ? 'All colours' : 'كل الألوان'}
          </button>
          {entry.colors.map((color) => (
            <button key={color.id} type="button" aria-pressed={colorId === color.id} onClick={() => setColorId(color.id)}>
              {english ? color.en : color.ar}
            </button>
          ))}
        </div>
      )}

      {photos.length > 0 ? (
        <div className="boox-model-gallery">
          {photos.map((photo, index) => (
            <figure key={photo.src}>
              <StoreImage
                src={photo.src}
                alt={`${entry.name} — ${english ? photo.color.en : photo.color.ar}`}
                width={photo.width}
                height={photo.height}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                priority={index === 0}
                className="boox-model-photo"
              />
              <figcaption>{entry.name} · {english ? photo.color.en : photo.color.ar}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="boox-model-empty">
          {english
            ? 'Photos for this model are not available yet. Request a quote and the store will help you.'
            : 'صور الموديل ده مش متاحة لسه. اطلب عرض سعر والمتجر هيساعدك.'}
        </p>
      )}

      {variants.length > 0 && (
        <section className="boox-model-variants" aria-label={english ? 'Listed configurations' : 'النسخ المسجلة في المتجر'}>
          <h2>{english ? 'Listed configurations' : 'النسخ المسجلة في المتجر'}</h2>
          {variants.map((variant) => {
            const variantPrice = shownPrice(variant)
            const priced = variantPrice !== null
            // A seeded model row's canonical href IS this model page;
            // linking it here would be a self-loop. Its real
            // destination is its own product page (priced or quote).
            // Other variants keep their canonical destination, and
            // anything that still resolves to this page is not linked.
            const href = variant.slug.startsWith('model-')
              ? `/products/${variant.slug}`
              : getStoreProductHref(variant)
            const selfHref = entry.slug === 'iphone-18-pro'
              ? '/iphone/18-pro'
              : entry.slug === 'iphone-18-pro-max'
                ? '/iphone/18-pro-max'
                : `/iphone/${entry.slug}`
            const content = (<>
                <span>{variant.name}{variant.storage_size ? ` · ${variant.storage_size}` : ''}{variant.color ? ` · ${variant.color}` : ''}</span>
                <span>{priced ? `${variantPrice?.toLocaleString(english ? 'en-US' : 'ar-EG')} ${english ? 'EGP' : 'ج.م'}` : english ? 'Request a quote' : 'اطلب عرض سعر'}</span>
              </>)
            return href === selfHref
              ? <div key={variant.id} className="boox-model-variant-row">{content}</div>
              : <Link key={variant.id} href={href}>{content}</Link>
          })}
        </section>
      )}
    </main>
  )
}
