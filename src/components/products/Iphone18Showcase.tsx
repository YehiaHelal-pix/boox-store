'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, PointerEvent as ReactPointerEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  Package,
  Share2,
  ShoppingBag,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import { useProducts } from '@/hooks/useProducts'
import { useFavorites } from '@/hooks/useFavorites'
import { useCart } from '@/store/cart'
import { useToastStore } from '@/components/ui/Toast'
import type { Product } from '@/types/database'
import StoreImage from '@/components/StoreImage'
import ProductFacts from '@/components/products/ProductFacts'
import styles from '@/app/iphone/[model]/page.module.css'
import { isStaticModelProduct } from '@/lib/model-catalog'
import { buildWhatsAppUrl, shownPrice } from '@/lib/products'

const COLORS = [
  { id: 'black', ar: 'أسود', en: 'Black' },
  { id: 'silver', ar: 'فضي', en: 'Silver' },
  { id: 'glacier', ar: 'جليدي', en: 'Glacier' },
  { id: 'burgundy', ar: 'برغندي', en: 'Burgundy' },
] as const

const SHOTS = [
  { id: 'finish', ar: 'اللون', en: 'Finish', extension: 'png' },
  { id: 'angle2', ar: 'زاوية جانبية', en: 'Side angle', extension: 'jpg' },
  { id: 'angle3', ar: 'زاوية إضافية', en: 'Detail angle', extension: 'jpg' },
  { id: 'box', ar: 'محتويات العلبة', en: 'In the box', extension: 'jpg' },
] as const

const STORAGE_ORDER = ['256GB', '512GB', '1TB', '2TB']

type ColorId = (typeof COLORS)[number]['id']
type ShotId = (typeof SHOTS)[number]['id']

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/[\s_-]/g, '').normalize('NFKC')
}

function matchesModel(product: Product, isMax: boolean): boolean {
  const value = product.name + ' ' + product.model
  return isMax ? /18\s*pro\s*max/i.test(value) : /18\s*pro(?!\s*max)/i.test(value)
}

function matchesColor(product: Product, colorId: ColorId): boolean {
  const color = COLORS.find((item) => item.id === colorId)
  if (!color) return false
  const productColor = normalize(product.color)
  return [color.id, color.ar, color.en].some((value) => normalize(value) === productColor)
}

function getPublicPrice(product: Product | null): number | null {
  return product ? shownPrice(product) : null
}

function getStorage(product: Product): string {
  return (product.storage_size || product.storage || '').trim()
}

export default function Iphone18Showcase() {
  const { model: modelParam } = useParams<{ model: string }>()
  const isMax = modelParam === '18-pro-max'
  const isValidModel = modelParam === '18-pro' || isMax
  const title = isMax ? 'iPhone 18 Pro Max' : 'iPhone 18 Pro'
  const model = isMax ? 'iphone-18-pro-max' : 'iphone-18-pro'
  const language = useSiteLanguage()
  const isEnglish = language === 'en'
  const pageDirection = isEnglish ? 'ltr' : 'rtl'
  const reduceMotion = useReducedMotion()

  const queryString = useMemo(
    () => 'category=iphone&search=' + encodeURIComponent(title),
    [title],
  )
  const { products, loading: productsLoading } = useProducts(queryString)

  const [color, setColor] = useState<ColorId>('black')
  const [activeShot, setActiveShot] = useState<ShotId>('finish')
  const [imageViewerOpen, setImageViewerOpen] = useState(false)
  const [imageZoomed, setImageZoomed] = useState(false)
  const viewerTriggerRef = useRef<HTMLButtonElement>(null)
  const viewerRef = useRef<HTMLElement>(null)
  const viewerCloseRef = useRef<HTMLButtonElement>(null)
  const [selectedStorage, setSelectedStorage] = useState('')
  const [notifyOpen, setNotifyOpen] = useState(false)
  const [notifyName, setNotifyName] = useState('')
  const [notifyPhone, setNotifyPhone] = useState('')
  const [notifyLoading, setNotifyLoading] = useState(false)
  const [notifySent, setNotifySent] = useState(false)
  const pointerStart = useRef<number | null>(null)

  const { isFavorite, toggleFavorite } = useFavorites()
  const addItem = useCart((state) => state.addItem)
  const addToast = useToastStore((state) => state.addToast)

  const modelProducts = useMemo(
    () => products.filter((product) => !isStaticModelProduct(product) && matchesModel(product, isMax)),
    [products, isMax],
  )

  const colorProducts = useMemo(
    () => modelProducts.filter((product) => matchesColor(product, color)),
    [modelProducts, color],
  )

  const storageOptions = useMemo(() => {
    const values = Array.from(new Set(colorProducts.map(getStorage).filter(Boolean)))
    return values.sort((a, b) => {
      const first = STORAGE_ORDER.indexOf(a.toUpperCase().replace(/\s/g, ''))
      const second = STORAGE_ORDER.indexOf(b.toUpperCase().replace(/\s/g, ''))
      return (first < 0 ? 99 : first) - (second < 0 ? 99 : second)
    })
  }, [colorProducts])

  useEffect(() => {
    if (storageOptions.length === 0) {
      if (selectedStorage) setSelectedStorage('')
      return
    }
    if (!storageOptions.includes(selectedStorage)) setSelectedStorage(storageOptions[0])
  }, [storageOptions, selectedStorage])

  useEffect(() => {
    if (!notifyOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotifyOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [notifyOpen])

  useEffect(() => {
    if (!imageViewerOpen) {
      setImageZoomed(false)
      return
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeImageViewer()
      if (event.key === 'Tab') {
        const controls = viewerRef.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])')
        const first = controls?.[0]
        const last = controls?.[controls.length - 1]
        if (!first || !last) return
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        const direction = event.key === 'ArrowLeft' ? 1 : -1
        setActiveShot((current) => {
          const index = SHOTS.findIndex((shot) => shot.id === current)
          return SHOTS[(index + direction + SHOTS.length) % SHOTS.length].id
        })
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    window.requestAnimationFrame(() => viewerCloseRef.current?.focus())
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      document.body.style.overflow = previousOverflow
    }
  }, [imageViewerOpen])

  const selectedVariant = useMemo(
    () =>
      colorProducts.find((product) => getStorage(product) === selectedStorage) ??
      colorProducts[0] ??
      // A priced seeded row (owner entered a price) must show even when
      // its colour is not the showcase default colour.
      modelProducts.find((product) => getPublicPrice(product) !== null) ??
      modelProducts[0] ??
      null,
    [colorProducts, modelProducts, selectedStorage],
  )

  const shots = useMemo(
    () => SHOTS.map((shot) => ({
      ...shot,
      src: isMax && color === 'burgundy' && shot.id !== 'angle3'
        ? '/images/boox-showcase/iphone-18-pro-max-burgundy-' + ({ finish: 'transparent.png', angle2: 'design.jpg', box: 'box.jpg' } as const)[shot.id]
        : '/images/iphone-official/' + model + '-' + color + '-' + shot.id + '.' + shot.extension,
      label: isMax && color === 'burgundy'
        ? ({ finish: isEnglish ? 'Boox Store showcase' : 'عرض بوكس ستور', angle2: isEnglish ? 'Device design' : 'تصميم الجهاز', angle3: isEnglish ? 'Detail angle' : 'زاوية إضافية', box: isEnglish ? 'Box and accessories' : 'العلبة والملحقات' } as const)[shot.id]
        : isEnglish ? shot.en : shot.ar,
    })),
    [model, color, isEnglish, isMax],
  )

  const activeShotIndex = Math.max(0, shots.findIndex((shot) => shot.id === activeShot))
  const currentShot = shots[activeShotIndex] ?? shots[0]
  const previousShot = shots[(activeShotIndex - 1 + shots.length) % shots.length]
  const nextShot = shots[(activeShotIndex + 1) % shots.length]
  const selectedColor = COLORS.find((item) => item.id === color) ?? COLORS[0]
  const colorLabel = selectedColor[language]
  const publicPrice = getPublicPrice(selectedVariant)
  const hasOriginalPrice =
    publicPrice !== null &&
    selectedVariant?.original_price !== null &&
    selectedVariant?.original_price !== undefined &&
    selectedVariant.original_price > publicPrice
  const unavailable = Boolean(selectedVariant && !selectedVariant.in_stock)
  const productHref = selectedVariant
    ? '/products/' + (selectedVariant.slug || selectedVariant.id)
    : '/products?model=' + encodeURIComponent(title)


  const highlights = selectedVariant?.highlights?.filter((item) => item.trim().length > 0) ?? []
  const description = selectedVariant?.short_description || selectedVariant?.description || (
    isEnglish
      ? 'Explore the official finishes and inspect the phone from multiple angles before choosing your configuration.'
      : 'استعرض الألوان الرسمية وتعرّف على الجهاز من زوايا متعددة قبل اختيار النسخة المناسبة.'
  )

  function closeImageViewer() {
    setImageViewerOpen(false)
    window.requestAnimationFrame(() => viewerTriggerRef.current?.focus())
  }

  function changeShot(direction: 1 | -1) {
    const index = (activeShotIndex + direction + shots.length) % shots.length
    setActiveShot(shots[index].id)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    pointerStart.current = event.clientX
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (pointerStart.current === null) return
    const distance = event.clientX - pointerStart.current
    pointerStart.current = null
    if (Math.abs(distance) < 42) return
    changeShot(distance < 0 ? 1 : -1)
  }

  function selectColor(nextColor: ColorId) {
    setColor(nextColor)
    setActiveShot('finish')
    setNotifyOpen(false)
    setNotifySent(false)
  }

  async function sharePage() {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
      } else {
        await navigator.clipboard.writeText(url)
        addToast(isEnglish ? 'Link copied' : 'تم نسخ رابط المنتج', 'success')
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      addToast(isEnglish ? 'Could not share this page' : 'تعذرت مشاركة الصفحة', 'error')
    }
  }

  function handleAddToCart() {
    if (!selectedVariant || !selectedVariant.in_stock || getPublicPrice(selectedVariant) === null) return
    addItem(selectedVariant)
    addToast(isEnglish ? 'Added to cart' : 'تمت إضافة المنتج إلى السلة', 'success')
  }

  async function submitAvailabilityRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedVariant || !notifyName.trim() || !notifyPhone.trim()) return
    setNotifyLoading(true)
    try {
      const response = await fetch('/api/callbacks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: notifyName.trim(),
          customer_phone: notifyPhone.trim(),
          product_id: selectedVariant.id,
        }),
      })
      if (!response.ok) throw new Error('request_failed')
      setNotifySent(true)
      addToast(isEnglish ? 'Your request has been received' : 'استلمنا طلبك بنجاح', 'success')
    } catch {
      addToast(isEnglish ? 'Could not send your request. Please try again.' : 'تعذر إرسال الطلب، حاول مرة أخرى', 'error')
    } finally {
      setNotifyLoading(false)
    }
  }

  function renderPurchaseAction() {
    if (unavailable) {
      return (
        <button type="button" onClick={() => { setNotifyOpen(true); setNotifySent(false) }} className={styles.primaryAction}>
          <Bell size={19} aria-hidden="true" />
          {isEnglish ? 'Notify me when available' : 'نبّهني لما يتوفر'}
        </button>
      )
    }

    if (selectedVariant && publicPrice !== null) {
      return (
        <button type="button" onClick={handleAddToCart} className={styles.primaryAction}>
          <ShoppingBag size={19} aria-hidden="true" />
          {isEnglish ? 'Add to cart' : 'أضف إلى السلة'}
        </button>
      )
    }

    if (selectedVariant) {
      return (
        <Link href={productHref} className={styles.primaryAction}>
          <ArrowLeft size={18} aria-hidden="true" />
          {isEnglish ? 'Request a quote' : 'اطلب عرض سعر'}
        </Link>
      )
    }

    return (
      <a href={buildWhatsAppUrl({ name: title, model: title, price_on_inquiry: true })} target="_blank" rel="noreferrer" className={styles.primaryAction}>
        <ShoppingBag size={19} aria-hidden="true" />
        {isEnglish ? 'Request a quote' : 'اطلب عرض سعر'}
      </a>
    )
  }

  if (!isValidModel) {
    return (
      <main className={styles.page} dir={pageDirection}>
        <h1 className="text-2xl font-bold">{isEnglish ? 'Product not found' : 'المنتج غير موجود'}</h1>
        <Link href="/products" className={styles.primaryAction}>
          {isEnglish ? 'Browse products' : 'استعرض المنتجات'}
        </Link>
      </main>
    )
  }

  return (
    <main className={styles.page} dir={pageDirection}>
      <div className={styles.breadcrumb}>
        <Link href="/products">{isEnglish ? 'Products' : 'المنتجات'}</Link>
        <ChevronLeft size={15} aria-hidden="true" />
        <span>iPhone</span>
        <ChevronLeft size={15} aria-hidden="true" />
        <span>{title}</span>
      </div>

      <nav className={styles.modelChips} aria-label={isEnglish ? 'Choose model' : 'اختار الموديل'}>
        {(['18-pro', '18-pro-max'] as const).map((option) => (
          <Link key={option} href={'/iphone/' + option} aria-current={modelParam === option ? 'page' : undefined}
            className={modelParam === option ? styles.modelActive : ''}>
            {option === '18-pro' ? 'iPhone 18 Pro' : 'iPhone 18 Pro Max'}
          </Link>
        ))}
      </nav>

      <div className={styles.grid}>
        <section className={styles.gallery} style={{ direction: pageDirection }} aria-label={isEnglish ? 'Product gallery' : 'معرض صور المنتج'}>
          <div className={styles.galleryBrand}>
            <Image src="/assets/boox-store-logo-original-cropped.png" alt="Boox Store" width={72} height={72} />
            <span>Boox Store</span>
          </div>
          <div className={styles.galleryHeading}>
            <div>
              <span className={styles.overline}>{isMax && color === 'burgundy' ? (isEnglish ? 'Boox Store gallery' : 'معرض بوكس ستور') : (isEnglish ? 'Product photography' : 'صور المنتج')}</span>
              <p>{isEnglish ? 'Explore every angle' : 'اكتشف كل زاوية'}</p>
            </div>
            <span className={styles.shotCount}>{String(activeShotIndex + 1).padStart(2, '0')} / 04</span>
          </div>

          <div className={styles.galleryLayout}>
            <div className={styles.thumbnails} aria-label={isEnglish ? 'Choose a photo' : 'اختر صورة'}>
              {shots.map((shot) => (
                <button
                  type="button"
                  key={shot.id}
                  onClick={() => setActiveShot(shot.id)}
                  aria-label={isEnglish ? 'Show ' + shot.en : 'عرض ' + shot.ar}
                  aria-pressed={activeShot === shot.id}
                  className={styles.thumbnail + (activeShot === shot.id ? ' ' + styles.thumbnailActive : '')}
                >
                  <StoreImage src={shot.src} alt="" width={88} height={88} sizes="88px" />
                </button>
              ))}
            </div>

            <div
              className={styles.stage}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => { pointerStart.current = null }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft') changeShot(1)
                if (event.key === 'ArrowRight') changeShot(-1)
              }}
              tabIndex={0}
              aria-label={isEnglish ? 'Swipe or use arrow keys to change product photos' : 'اسحب أو استخدم الأسهم لتغيير صور المنتج'}
            >
              <div className={styles.stageMeta}>
                <span>{isEnglish ? 'iPhone 18 Pro collection' : 'مجموعة iPhone 18 Pro'}</span>
                <span>{colorLabel}</span>
              </div>
              <div className={styles.stageDisc} aria-hidden="true" />

              <div className={styles.coverflowPeek + ' ' + styles.coverflowPrevious} aria-hidden="true">
                <Image src={previousShot.src} alt="" fill sizes="20vw" />
              </div>
              <div className={styles.coverflowPeek + ' ' + styles.coverflowNext} aria-hidden="true">
                <Image src={nextShot.src} alt="" fill sizes="20vw" />
              </div>

              <button type="button" className={styles.mainImageButton}
                onClick={() => setImageViewerOpen(true)}
                aria-label={isEnglish ? 'Enlarge product image' : 'تكبير صورة المنتج'}>
                <StoreImage src={currentShot.src} alt={title + ' ' + colorLabel + ' ' + currentShot.label}
                  width={1000} height={1000} sizes="(max-width: 760px) 100vw, 56vw" priority className={styles.mainImage} />
              </button>


              <button type="button" onClick={() => changeShot(-1)} className={styles.arrow + ' ' + styles.arrowPrevious} aria-label={isEnglish ? 'Previous photo' : 'الصورة السابقة'}>
                <ChevronLeft size={23} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => changeShot(1)} className={styles.arrow + ' ' + styles.arrowNext} aria-label={isEnglish ? 'Next photo' : 'الصورة التالية'}>
                <ChevronRight size={23} aria-hidden="true" />
              </button>

              {!unavailable && (
                <button
                  ref={viewerTriggerRef}
                  type="button"
                  onClick={() => setImageViewerOpen(true)}
                  className={styles.zoomButton}
                  aria-label={isEnglish ? 'View product photo full screen' : 'عرض صورة المنتج بملء الشاشة'}
                >
                  <Maximize2 size={18} aria-hidden="true" />
                </button>
              )}


            </div>
          </div>

          <div className={styles.galleryFoot}>
            <div className={styles.galleryProgress} aria-hidden="true">
              {shots.map((shot, index) => (
                <span key={shot.id} className={index === activeShotIndex ? styles.progressActive : ''} />
              ))}
            </div>
            <span>{isMax && color === 'burgundy' ? (isEnglish ? 'Showcase, design and packaging' : 'العرض والتصميم والعلبة') : (isEnglish ? 'Explore the available views' : 'استكشف زوايا العرض')}</span>
          </div>
        </section>

        <section className={styles.details} style={{ direction: pageDirection }}>
          <div className={styles.titleRow}>
            <div>
              <span className={styles.brand}>Apple</span>
              <h1 className={styles.title}>{title}</h1>
              <p className={styles.subtitle}>{isEnglish ? 'Designed to be explored.' : 'تفاصيل تستحق أن تكتشفها.'}</p>
            </div>
            {selectedVariant && (
              <button
                type="button"
                onClick={() => toggleFavorite(selectedVariant.id)}
                className={styles.iconButton + (isFavorite(selectedVariant.id) ? ' ' + styles.favoriteActive : '')}
                aria-label={isEnglish ? 'Toggle favorite' : 'أضف إلى المفضلة'}
                aria-pressed={isFavorite(selectedVariant.id)}
              >
                <Heart size={21} fill={isFavorite(selectedVariant.id) ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>

          <p className={styles.description}>{description}</p>

          <div className={styles.proofStrip}>
            <div><Package size={19} aria-hidden="true" /><span>{isEnglish ? 'Official photos' : 'صور رسمية'}</span></div>
            <div><Check size={19} aria-hidden="true" /><span>{isEnglish ? 'Four views per finish' : 'أربع زوايا لكل لون'}</span></div>
            <div><Share2 size={19} aria-hidden="true" /><span>{isEnglish ? 'Easy to share' : 'سهولة المشاركة'}</span></div>
          </div>

          {selectedVariant && <ProductFacts product={selectedVariant} english={isEnglish} />}

          {highlights.length > 0 && (
            <ul className={styles.highlights}>
              {highlights.map((item) => <li key={item}><Check size={16} aria-hidden="true" />{item}</li>)}
            </ul>
          )}

          <div className={styles.optionBlock}>
            <div className={styles.sectionHeading}>
              <h2>{isEnglish ? 'Choose your finish' : 'اختر اللون'}</h2>
              <span>{colorLabel}</span>
            </div>
            <div className={styles.colors}>
              {COLORS.map((item) => {
                const itemVariants = modelProducts.filter((product) => matchesColor(product, item.id))
                const itemUnavailable = itemVariants.length > 0 && itemVariants.every((product) => !product.in_stock)
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => selectColor(item.id)}
                    aria-pressed={color === item.id}
                    className={styles.colorOption + (color === item.id ? ' ' + styles.colorOptionActive : '')}
                  >
                    <span className={styles.colorPhoto} style={{ opacity: itemUnavailable ? 0.42 : 1 }}>
                      <Image
                        src={'/images/iphone-official/' + model + '-' + item.id + '-finish.png'}
                        alt=""
                        width={64}
                        height={64}
                        sizes="64px"
                      />
                    </span>
                    <span>{item[language]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className={styles.optionBlock}>
            <div className={styles.sectionHeading}>
              <h2>{isEnglish ? 'Photo angle' : 'زاوية الصورة'}</h2>
            </div>
            <div className={styles.angleOptions}>
              {shots.map((shot) => (
                <button type="button" key={shot.id} aria-pressed={activeShot === shot.id}
                  onClick={() => setActiveShot(shot.id)}>
                  {shot.label}
                </button>
              ))}
            </div>
          </div>

          {storageOptions.length > 0 && (
            <div className={styles.optionBlock}>
              <div className={styles.sectionHeading}>
                <h2>{isEnglish ? 'Storage' : 'سعة التخزين'}</h2>
                <span>{selectedStorage}</span>
              </div>
              <div className={styles.storageOptions}>
                {storageOptions.map((storage) => (
                  <button
                    type="button"
                    key={storage}
                    onClick={() => setSelectedStorage(storage)}
                    aria-pressed={selectedStorage === storage}
                    className={selectedStorage === storage ? styles.storageActive : ''}
                  >
                    {storage}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className={styles.pricePanel} aria-live="polite">
            {publicPrice !== null ? (
              <div className={styles.priceRow}>
                <strong>{publicPrice.toLocaleString(isEnglish ? 'en-US' : 'ar-EG')} {isEnglish ? 'EGP' : 'ج.م'}</strong>
                {hasOriginalPrice && selectedVariant?.original_price !== null && selectedVariant?.original_price !== undefined && (
                  <del>{selectedVariant.original_price.toLocaleString(isEnglish ? 'en-US' : 'ar-EG')} {isEnglish ? 'EGP' : 'ج.م'}</del>
                )}
              </div>
            ) : selectedVariant && selectedVariant.in_stock ? (
              <p className={styles.quoteText}>{isEnglish ? 'Request a quote for this configuration' : 'اطلب عرض سعر لهذه النسخة'}</p>
            ) : !selectedVariant && !productsLoading ? (
              <p className={styles.quoteText}>{isEnglish ? 'Request a quote for this model' : 'اطلب عرض سعر لهذا الموديل'}</p>
            ) : productsLoading ? (
              <p className={styles.quoteText}>{isEnglish ? 'Loading store options…' : 'جارٍ تحميل خيارات المتجر…'}</p>
            ) : null}
          </div>

          <div className={styles.desktopActions}>
            {renderPurchaseAction()}
            <Link href={'/products?category=cases&search=' + encodeURIComponent(title)} className={styles.secondaryAction}>
              {isEnglish ? 'Phone cases' : 'جرابات الهاتف'}
            </Link>
            <button type="button" onClick={sharePage} className={styles.secondaryAction}>
              <Share2 size={18} aria-hidden="true" />
              {isEnglish ? 'Share' : 'مشاركة'}
            </button>
          </div>

          <div className={styles.trustNote}>
            <span><Check size={17} aria-hidden="true" />{isEnglish ? 'Product details are managed by Boox Store' : 'بيانات النسخ والأسعار تُدار من المتجر'}</span>
            <span><Package size={17} aria-hidden="true" />{isEnglish ? 'Choose a finish to view its official photos' : 'اختر اللون لمشاهدة صوره الرسمية'}</span>
          </div>
        </section>
      </div>

      <div className={styles.mobileActions} dir={pageDirection}>
        <div className={styles.mobilePrice}>
          {publicPrice !== null
            ? publicPrice.toLocaleString(isEnglish ? 'en-US' : 'ar-EG') + (isEnglish ? ' EGP' : ' ج.م')
            : isEnglish ? 'Choose your configuration' : 'اختر النسخة المناسبة'}
        </div>
        {renderPurchaseAction()}
      </div>

      {imageViewerOpen && (
        <div
          className={styles.viewerBackdrop}
          role="presentation"
          onClick={(event) => { if (event.target === event.currentTarget) closeImageViewer() }}
        >
          <section ref={viewerRef} className={styles.imageViewer} role="dialog" aria-modal="true" aria-label={isEnglish ? 'Full screen product photo' : 'صورة المنتج بملء الشاشة'} dir={pageDirection}>
            <div className={styles.viewerToolbar}>
              <span>{title} · {colorLabel} · {currentShot.label}</span>
              <div className={styles.viewerControls}>
                <button type="button" className={styles.viewerControl} onClick={() => setImageZoomed((value) => !value)} aria-label={imageZoomed ? (isEnglish ? 'Fit image to screen' : 'ملاءمة الصورة للشاشة') : (isEnglish ? 'Zoom into image' : 'تكبير الصورة')}>
                  {imageZoomed ? <ZoomOut size={20} aria-hidden="true" /> : <ZoomIn size={20} aria-hidden="true" />}
                </button>
                <button ref={viewerCloseRef} type="button" className={styles.viewerControl} onClick={closeImageViewer} aria-label={isEnglish ? 'Close full screen photo' : 'إغلاق الصورة'}>
                  <X size={21} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div
              className={styles.viewerStage}
              onDoubleClick={() => setImageZoomed((value) => !value)}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => { pointerStart.current = null }}
            >
              <Image
                key={currentShot.src}
                src={currentShot.src}
                alt={title + ' ' + colorLabel + ' ' + currentShot.label}
                fill
                sizes="100vw"
                priority
                className={styles.viewerImage + (imageZoomed ? ' ' + styles.viewerImageZoomed : '')}
              />
              <button type="button" className={styles.viewerArrow + ' ' + styles.viewerArrowPrevious} onClick={() => setActiveShot((current) => { const index = SHOTS.findIndex((shot) => shot.id === current); return SHOTS[(index - 1 + SHOTS.length) % SHOTS.length].id })} aria-label={isEnglish ? 'Previous photo' : 'الصورة السابقة'}><ChevronLeft size={24} aria-hidden="true" /></button>
              <button type="button" className={styles.viewerArrow + ' ' + styles.viewerArrowNext} onClick={() => setActiveShot((current) => { const index = SHOTS.findIndex((shot) => shot.id === current); return SHOTS[(index + 1) % SHOTS.length].id })} aria-label={isEnglish ? 'Next photo' : 'الصورة التالية'}><ChevronRight size={24} aria-hidden="true" /></button>
            </div>
            <p className={styles.viewerHint}>{imageZoomed ? (isEnglish ? 'Double-click to fit' : 'انقر مرتين لملاءمة الصورة') : (isEnglish ? 'Double-click to zoom' : 'انقر مرتين للتكبير')}</p>
          </section>
        </div>
      )}

      {notifyOpen && selectedVariant && (
        <div className={styles.modalBackdrop} role="presentation" onClick={(event) => {
          if (event.target === event.currentTarget) setNotifyOpen(false)
        }}>
          <section className={styles.notifyModal} role="dialog" aria-modal="true" aria-labelledby="boox-notify-title" dir={pageDirection}>
            <button type="button" className={styles.modalClose} onClick={() => setNotifyOpen(false)} aria-label={isEnglish ? 'Close' : 'إغلاق'}>
              <X size={20} />
            </button>
            {notifySent ? (
              <div className={styles.notifySuccess}>
                <span><Check size={25} /></span>
                <h2>{isEnglish ? 'Request received' : 'تم استلام طلبك'}</h2>
                <p>{isEnglish ? 'The store team will contact you about this configuration.' : 'سيتواصل معك فريق المتجر بخصوص هذه النسخة.'}</p>
                <button type="button" className={styles.primaryAction} onClick={() => setNotifyOpen(false)}>
                  {isEnglish ? 'Done' : 'تم'}
                </button>
              </div>
            ) : (
              <>
                <span className={styles.modalKicker}>{isEnglish ? 'Availability request' : 'طلب إشعار بالتوفر'}</span>
                <h2 id="boox-notify-title">{isEnglish ? 'Notify me when available' : 'نبّهني لما يتوفر'}</h2>
                <p>{isEnglish ? 'Leave your contact details for this exact color and storage.' : 'اترك بياناتك لهذه النسخة المحددة باللون والسعة.'}</p>
                <div className={styles.notifyVariant}>{title} · {colorLabel} · {getStorage(selectedVariant)}</div>
                <form onSubmit={submitAvailabilityRequest} className={styles.notifyForm}>
                  <label>
                    <span>{isEnglish ? 'Your name' : 'الاسم'}</span>
                    <input value={notifyName} onChange={(event) => setNotifyName(event.target.value)} autoComplete="name" required />
                  </label>
                  <label>
                    <span>{isEnglish ? 'Phone number' : 'رقم الهاتف'}</span>
                    <input value={notifyPhone} onChange={(event) => setNotifyPhone(event.target.value)} type="tel" inputMode="tel" autoComplete="tel" required />
                  </label>
                  <button type="submit" disabled={notifyLoading} className={styles.primaryAction}>
                    <Bell size={18} />
                    {notifyLoading ? (isEnglish ? 'Sending…' : 'جارٍ الإرسال…') : (isEnglish ? 'Send request' : 'إرسال الطلب')}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
