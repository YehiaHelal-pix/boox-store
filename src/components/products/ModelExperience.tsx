'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, MessageCircle, Minus, Pause, Play, Plus } from 'lucide-react'
import StoreImage from '@/components/StoreImage'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import { IPHONE_MODELS } from '@/lib/apple-data'
import { isStaticModelProduct, type ModelCatalogEntry } from '@/lib/model-catalog'
import { modelLabelMatches } from '@/lib/search-text'
import { getStoreProductHref, shownPrice } from '@/lib/products'
import { OWNER_LINKS } from '@/lib/site-links'
import { TRADELINE_MEDIA, type TradelineColor } from '@/lib/tradeline-media.generated'
import type { Product } from '@/types/database'

// Tradeline-style product experience for every catalog model: large
// swipeable carousel (video as a slide with a silent play button — the
// video file itself loads only after the customer presses play),
// colour circles that swap the gallery, storage buttons, quantity and
// a clear quote/order CTA carrying the exact selection to WhatsApp.
// Models with extracted media use it; the rest keep their catalog
// photos. Prices are never taken from anywhere — quote-only until the
// owner enters his own.

interface ExperienceColor {
  id: string
  ar: string
  en: string
  hex: string | null
  images: { src: string; width: number; height: number }[]
  video: { src: string; poster: string | null } | null
}

function experienceColors(entry: ModelCatalogEntry): ExperienceColor[] {
  const extracted = TRADELINE_MEDIA[entry.slug]
  if (extracted) {
    return extracted.colors.map((color: TradelineColor) => ({
      id: color.id, ar: color.ar, en: color.en, hex: color.hex,
      images: color.images,
      video: color.video ? { src: color.video.src, poster: color.video.poster } : null,
    }))
  }
  return entry.colors
    .filter((color) => color.images.length > 0 && color.id !== 'multi' && color.id !== 'uncertain')
    .map((color) => ({
      id: color.id, ar: color.ar, en: color.en, hex: null,
      images: color.images, video: null,
    }))
}

export default function ModelExperience({ entry }: { entry: ModelCatalogEntry }) {
  const english = useSiteLanguage() === 'en'
  const colors = useMemo(() => experienceColors(entry), [entry])
  const storages = useMemo(() => {
    const spec = IPHONE_MODELS.find((model) => model.name === entry.name)?.storageOptions ?? []
    if (spec.length) return spec
    return TRADELINE_MEDIA[entry.slug]?.storages ?? []
  }, [entry])

  const [colorId, setColorId] = useState(colors[0]?.id ?? '')
  const [storage, setStorage] = useState(storages[0] ?? '')
  const [quantity, setQuantity] = useState(1)
  const [slide, setSlide] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [variants, setVariants] = useState<Product[]>([])
  const trackRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const color = colors.find((c) => c.id === colorId) ?? colors[0]
  const slides = useMemo(() => {
    if (!color) return []
    const items: ({ kind: 'video' } | { kind: 'image'; src: string; width: number; height: number })[] = []
    if (color.video) items.push({ kind: 'video' })
    for (const image of color.images) items.push({ kind: 'image', ...image })
    return items
  }, [color])

  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/products?category=iphone&search=${encodeURIComponent(entry.name)}`, { cache: 'no-store', signal: controller.signal })
      .then(async (response) => (response.ok ? (await response.json()) as Product[] : []))
      .then((products) => {
        if (controller.signal.aborted || !Array.isArray(products)) return
        setVariants(products.filter((product) => !isStaticModelProduct(product) && (modelLabelMatches(product.model, entry.name) || modelLabelMatches(product.name, entry.name))))
      })
      .catch(() => undefined)
    return () => controller.abort()
  }, [entry.name])

  const goTo = (index: number) => {
    const track = trackRef.current
    if (!track) return
    const clamped = Math.max(0, Math.min(index, slides.length - 1))
    track.scrollTo({ left: clamped * track.clientWidth * (english ? 1 : -1), behavior: 'smooth' })
    setSlide(clamped)
  }

  const onScroll = () => {
    const track = trackRef.current
    if (!track || track.clientWidth === 0) return
    setSlide(Math.round(Math.abs(track.scrollLeft) / track.clientWidth))
  }

  const pickColor = (id: string) => {
    setColorId(id)
    setPlaying(false)
    setProgress(0)
    setSlide(0)
    trackRef.current?.scrollTo({ left: 0 })
  }

  const toggleVideo = () => {
    const video = videoRef.current
    if (!video) { setPlaying(true); return }
    if (video.paused) { void video.play(); setPlaying(true) }
    else { video.pause(); setPlaying(false) }
  }

  const selection = [
    entry.name,
    color ? (english ? color.en : color.ar) : '',
    storage,
    quantity > 1 ? `× ${quantity}` : '',
  ].filter(Boolean).join(' · ')
  const quoteText = english
    ? `Hello Boox Store, I'd like a quote for: ${selection}`
    : `أهلاً Boox Store، عايز عرض سعر لـ: ${selection}`
  const quoteUrl = `${OWNER_LINKS.whatsapp}?text=${encodeURIComponent(quoteText)}`

  return (
    <main className="boox-exp" dir={english ? 'ltr' : 'rtl'}>
      <div className="boox-exp-grid">
        <section className="boox-exp-gallery" aria-label={english ? 'Product gallery' : 'معرض المنتج'}>
          {slides.length > 0 ? (
            <>
              <div className="boox-exp-track" ref={trackRef} onScroll={onScroll}>
                {slides.map((item, index) => (
                  <div className="boox-exp-slide" key={item.kind === 'video' ? 'video' : item.src}>
                    {item.kind === 'video' && color?.video ? (
                      <div className="boox-exp-video">
                        {playing ? (
                          <video
                            ref={videoRef}
                            src={color.video.src}
                            poster={color.video.poster ?? undefined}
                            autoPlay
                            muted
                            playsInline
                            loop
                            preload="auto"
                            onTimeUpdate={(e) => {
                              const v = e.currentTarget
                              if (v.duration > 0) setProgress(v.currentTime / v.duration)
                            }}
                            onClick={toggleVideo}
                          />
                        ) : (
                          <>
                            {color.video.poster && (
                              <StoreImage src={color.video.poster} alt={`${entry.name} — ${english ? 'video' : 'فيديو'}`} width={1080} height={608} priority={index === 0} className="boox-exp-photo" />
                            )}
                            <button type="button" className="boox-exp-play" onClick={toggleVideo} aria-label={english ? 'Play video' : 'تشغيل الفيديو'}>
                              <Play size={30} aria-hidden="true" />
                            </button>
                          </>
                        )}
                        {playing && (
                          <>
                            <button type="button" className="boox-exp-pause" onClick={toggleVideo} aria-label={english ? 'Pause video' : 'إيقاف الفيديو'}>
                              <Pause size={18} aria-hidden="true" />
                            </button>
                            <div className="boox-exp-progress" aria-hidden="true">
                              <span style={{ width: `${Math.round(progress * 100)}%` }} />
                            </div>
                          </>
                        )}
                      </div>
                    ) : item.kind === 'image' ? (
                      <StoreImage
                        src={item.src}
                        alt={`${entry.name} — ${color ? (english ? color.en : color.ar) : ''}`}
                        width={item.width}
                        height={item.height}
                        sizes="(max-width: 900px) 100vw, 55vw"
                        priority={index === 0}
                        className="boox-exp-photo"
                      />
                    ) : null}
                  </div>
                ))}
              </div>
              {slides.length > 1 && (
                <>
                  <button type="button" className="boox-exp-arrow boox-exp-arrow-prev" onClick={() => goTo(slide - 1)} aria-label={english ? 'Previous' : 'السابق'}>
                    {english ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
                  </button>
                  <button type="button" className="boox-exp-arrow boox-exp-arrow-next" onClick={() => goTo(slide + 1)} aria-label={english ? 'Next' : 'التالي'}>
                    {english ? <ChevronRight size={22} /> : <ChevronLeft size={22} />}
                  </button>
                  <div className="boox-exp-dots" aria-hidden="true">
                    {slides.map((item, index) => (
                      <span key={index} data-active={index === slide || undefined} data-video={item.kind === 'video' || undefined} />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <p className="boox-model-empty">
              {english
                ? 'Photos for this model are not available yet. Request a quote and the store will help you.'
                : 'صور الموديل ده مش متاحة لسه. اطلب عرض سعر والمتجر هيساعدك.'}
            </p>
          )}
        </section>

        <section className="boox-exp-panel">
          <h1>{entry.name}</h1>
          <p className="boox-exp-quote-note">
            {english ? 'Price on request — ask for today’s quote.' : 'السعر عند الطلب — اسأل عن عرض سعر النهارده.'}
          </p>

          {colors.length > 0 && (
            <div className="boox-exp-group">
              <h2>{english ? 'Colour' : 'اللون'}: <span>{color ? (english ? color.en : color.ar) : ''}</span></h2>
              <div className="boox-exp-colors" role="group" aria-label={english ? 'Choose colour' : 'اختر اللون'}>
                {colors.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={c.id === color?.id}
                    aria-label={english ? c.en : c.ar}
                    title={english ? c.en : c.ar}
                    onClick={() => pickColor(c.id)}
                    style={c.hex ? { background: c.hex } : undefined}
                    data-text={!c.hex || undefined}
                  >
                    {!c.hex && (english ? c.en : c.ar)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {storages.length > 0 && (
            <div className="boox-exp-group">
              <h2>{english ? 'Storage' : 'المساحة'}</h2>
              <div className="boox-exp-storages" role="group" aria-label={english ? 'Choose storage' : 'اختر المساحة'}>
                {storages.map((option) => (
                  <button key={option} type="button" aria-pressed={option === storage} onClick={() => setStorage(option)}>
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="boox-exp-group boox-exp-qty-row">
            <h2>{english ? 'Quantity' : 'الكمية'}</h2>
            <div className="boox-exp-qty">
              <button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label={english ? 'Decrease' : 'تقليل'}><Minus size={18} /></button>
              <output aria-live="polite">{quantity}</output>
              <button type="button" onClick={() => setQuantity(Math.min(10, quantity + 1))} aria-label={english ? 'Increase' : 'زيادة'}><Plus size={18} /></button>
            </div>
          </div>

          <div className="boox-exp-summary" aria-label={english ? 'Your selection' : 'اختيارك'}>
            <span>{selection}</span>
            <strong>{english ? 'Request a quote' : 'اطلب عرض سعر'}</strong>
          </div>

          <a className="boox-exp-cta" href={quoteUrl} target="_blank" rel="noreferrer">
            <MessageCircle size={20} aria-hidden="true" />
            {english ? 'Order / request a quote on WhatsApp' : 'اطلب / اطلب عرض سعر على واتساب'}
          </a>
          <Link className="boox-exp-back" href="/products">{english ? 'All devices' : 'كل الأجهزة'}</Link>

          {(() => {
            const priced = variants.find((variant) => shownPrice(variant) !== null)
            if (!priced) return null
            const price = shownPrice(priced)
            return (
              <Link className="boox-exp-priced" href={`/products/${priced.slug}`}>
                <span>{english ? 'Listed in store' : 'مسجل في المتجر'}: {priced.name}</span>
                <strong>{price?.toLocaleString(english ? 'en-US' : 'ar-EG')} {english ? 'EGP' : 'ج.م'}</strong>
              </Link>
            )
          })()}
          <div className="boox-exp-links">
            <Link href={`/products?category=cases&search=${encodeURIComponent(entry.name)}`}>
              {english ? 'Phone cases for this model' : 'جرابات الهاتف لهذا الموديل'}
            </Link>
            <button type="button" onClick={() => {
              const url = window.location.href
              if (navigator.share) void navigator.share({ title: entry.name, url }).catch(() => undefined)
              else void navigator.clipboard?.writeText(url).catch(() => undefined)
            }}>
              {english ? 'Share' : 'مشاركة'}
            </button>
          </div>

          <div className="boox-exp-specs">
            <h2>{english ? 'Summary' : 'ملخص'}</h2>
            <dl>
              <div><dt>{english ? 'Model' : 'الموديل'}</dt><dd>{entry.name}</dd></div>
              {colors.length > 0 && (
                <div><dt>{english ? 'Shown colours' : 'الألوان المعروضة'}</dt><dd>{colors.map((c) => (english ? c.en : c.ar)).join('، ')}</dd></div>
              )}
              {storages.length > 0 && (
                <div><dt>{english ? 'Storage options' : 'المساحات'}</dt><dd>{storages.join(' · ')}</dd></div>
              )}
              <div><dt>{english ? 'Condition' : 'الحالة'}</dt><dd>{english ? 'Confirmed with the store' : 'تتأكد مع المتجر'}</dd></div>
              <div><dt>{english ? 'Price' : 'السعر'}</dt><dd>{english ? 'On request' : 'عند الطلب'}</dd></div>
            </dl>
          </div>
        </section>
      </div>

      {variants.length > 0 && (
        <section className="boox-model-variants" aria-label={english ? 'Listed configurations' : 'النسخ المسجلة في المتجر'}>
          <h2>{english ? 'Listed configurations' : 'النسخ المسجلة في المتجر'}</h2>
          {variants.map((variant) => {
            const variantPrice = shownPrice(variant)
            const priced = variantPrice !== null
            const href = variant.slug.startsWith('model-')
              ? `/products/${variant.slug}`
              : getStoreProductHref(variant)
            const content = (<>
              <span>{variant.name}{variant.storage_size ? ` · ${variant.storage_size}` : ''}{variant.color ? ` · ${variant.color}` : ''}</span>
              <span>{priced ? `${variantPrice?.toLocaleString(english ? 'en-US' : 'ar-EG')} ${english ? 'EGP' : 'ج.م'}` : english ? 'Request a quote' : 'اطلب عرض سعر'}</span>
            </>)
            return href === `/iphone/${entry.slug}` || href === '/iphone/18-pro' || href === '/iphone/18-pro-max'
              ? <div key={variant.id} className="boox-model-variant-row">{content}</div>
              : <Link key={variant.id} href={href}>{content}</Link>
          })}
        </section>
      )}
    </main>
  )
}
