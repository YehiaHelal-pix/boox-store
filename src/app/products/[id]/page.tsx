'use client'

import { useEffect, useMemo, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight, BatteryFull, Check, ChevronLeft, Cpu, HardDrive,
  MessageCircle, PackageCheck, Palette, ShieldCheck, Smartphone, Truck, Wifi,
} from 'lucide-react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import type { Product } from '@/types/database'
import { buildWhatsAppUrl, getConditionLabel, getStoreProductHref } from '@/lib/products'
import ProductGallery from '@/components/products/ProductGallery'
import ShareButton from '@/components/products/ShareButton'
import AddToCartBtn from '@/components/products/AddToCartBtn'
import ProductViewTracker from '@/components/products/ProductViewTracker'
import ProductCard from '@/components/ProductCard'
import '../../product-detail.css'

function visiblePrice(product: Product): number | null {
  if (product.condition !== 'new' || product.price_on_inquiry || product.price_hidden) return null
  if (typeof product.price !== 'number' || !Number.isFinite(product.price) || product.price <= 0) return null
  return product.price
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 0 }).format(value) + ' ج.م'
}

function productImages(product: Product): string[] {
  return Array.from(new Set([product.image_url, ...(product.images || [])].filter((value): value is string => Boolean(value && value.trim()))))
}

type Spec = { label: string; value: string; icon: LucideIcon }

export default function ProductPage() {
  const params = useParams<{ id: string }>()
  const identifier = params.id
  const [product, setProduct] = useState<Product | null>(null)
  const [variants, setVariants] = useState<Product[]>([])
  const [similar, setSimilar] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 12_000)

    setLoading(true)
    setError('')
    setProduct(null)

    async function load() {
      try {
        const response = await fetch('/api/products/' + encodeURIComponent(identifier), {
          cache: 'no-store',
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        })
        const payload: unknown = await response.json().catch(() => null)
        if (!response.ok || !payload || typeof payload !== 'object' || Array.isArray(payload) || 'error' in payload) {
          const message = response.status === 404
            ? 'المنتج مش متاح دلوقتي'
            : 'حصلت مشكلة وإحنا بنحمّل المنتج. جرّب تاني.'
          throw new Error(message)
        }
        if (!controller.signal.aborted) setProduct(payload as Product)
      } catch (cause) {
        if (controller.signal.aborted && !timedOut) return
        setError(timedOut
          ? 'التحميل أخد وقت أطول من المعتاد. جرّب تاني.'
          : cause instanceof Error ? cause.message : 'مش قادرين نوصل للمنتج دلوقتي.')
      } finally {
        window.clearTimeout(timeout)
        if (!controller.signal.aborted || timedOut) setLoading(false)
      }
    }

    void load()
    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [identifier, retry])

  useEffect(() => {
    if (!product) return
    const currentProduct = product
    const controller = new AbortController()

    async function loadRelated() {
      try {
        const variantQuery = new URLSearchParams({ limit: '24' })
        if (currentProduct.category) variantQuery.set('category', currentProduct.category)
        if (currentProduct.model?.trim()) variantQuery.set('model', currentProduct.model.trim())

        const similarQuery = new URLSearchParams({ limit: '8' })
        if (currentProduct.category) similarQuery.set('category', currentProduct.category)

        const [variantResponse, similarResponse] = await Promise.all([
          currentProduct.model?.trim()
            ? fetch('/api/products?' + variantQuery.toString(), { cache: 'no-store', signal: controller.signal })
            : Promise.resolve(null),
          currentProduct.category
            ? fetch('/api/products?' + similarQuery.toString(), { cache: 'no-store', signal: controller.signal })
            : Promise.resolve(null),
        ])

        const [variantPayload, similarPayload] = await Promise.all(
          [variantResponse, similarResponse].map(async (response) => {
            if (!response || !response.ok) return []
            const data: unknown = await response.json()
            return Array.isArray(data) ? data as Product[] : []
          }),
        )
        if (controller.signal.aborted) return

        setVariants(variantPayload.filter((item) =>
          item.id !== currentProduct.id && item.model === currentProduct.model && item.is_available && item.is_visible,
        ))
        setSimilar(similarPayload
          .filter((item) => item.id !== currentProduct.id && item.is_available && item.is_visible)
          .slice(0, 4))
      } catch {
        if (!controller.signal.aborted) {
          setVariants([])
          setSimilar([])
        }
      }
    }

    setVariants([])
    setSimilar([])
    void loadRelated()
    return () => controller.abort()
  }, [product])

  const images = useMemo(() => product ? productImages(product) : [], [product])
  const price = product ? visiblePrice(product) : null
  const available = Boolean(product?.is_available && product?.in_stock)
  const whatsappUrl = product ? buildWhatsAppUrl({ ...product, price_on_inquiry: price === null }) : '#'

  const specs = useMemo<Spec[]>(() => {
    if (!product) return []
    const entries: Spec[] = [
      { label: 'الموديل', value: product.device_model || product.model || '', icon: Smartphone },
      { label: 'السعة', value: product.storage_size || product.storage || '', icon: HardDrive },
      { label: 'اللون', value: product.color || '', icon: Palette },
      { label: 'البطارية', value: typeof product.battery_health === 'number' && product.battery_health > 0 ? product.battery_health + '%' : '', icon: BatteryFull },
      { label: 'المعالج', value: product.processor || '', icon: Cpu },
      { label: 'الرام', value: product.ram || '', icon: PackageCheck },
      { label: 'الشاشة', value: product.screen_size || '', icon: Smartphone },
      { label: 'الشبكة', value: product.network === 'unlocked' ? 'مفتوح على كل الشبكات' : product.network || '', icon: Wifi },
    ]
    return entries.filter((item) => item.value.trim() !== '')
  }, [product])

  if (loading) {
    return (
      <main className="boox-product-page" dir="rtl">
        <div className="boox-product-skeleton" aria-label="جاري تحميل المنتج">
          <div className="boox-product-skeleton-image" />
          <div className="boox-product-skeleton-copy"><span /><span /><span /><span /><span /></div>
        </div>
      </main>
    )
  }

  if (!product || error) {
    return (
      <main className="boox-product-page" dir="rtl">
        <section className="boox-product-error" role="alert">
          <div className="boox-product-error-icon"><Smartphone size={34} /></div>
          <h1>مش قادرين نعرض المنتج</h1>
          <p>{error || 'المنتج ده مش متاح حالياً.'}</p>
          <div className="boox-product-error-actions">
            <button type="button" onClick={() => setRetry((value) => value + 1)}>جرّب تاني</button>
            <Link href="/products">ارجع للمنتجات</Link>
          </div>
        </section>
      </main>
    )
  }

  const shortDescription = product.short_description?.trim() || product.description?.trim() || ''
  const warranty = typeof product.warranty_days === 'number' && product.warranty_days > 0
    ? product.warranty_days + ' يوم'
    : ''
  const discount = price !== null && product.original_price && product.original_price > price
    ? Math.round(((product.original_price - price) / product.original_price) * 100)
    : 0

  return (
    <main className="boox-product-page" dir="rtl">
      <ProductViewTracker productId={product.id} />

      <nav className="boox-product-breadcrumb" aria-label="مسار الصفحة">
        <Link href="/">الرئيسية</Link><ChevronLeft size={14} />
        <Link href="/products">المنتجات</Link><ChevronLeft size={14} />
        <span>{product.name}</span>
      </nav>

      <div className="boox-product-layout">
        <div className="boox-product-visual-column">
          <ProductGallery key={product.id} images={images} productName={product.name} />
          <div className="boox-product-gallery-note"><span>✦</span> اسحب الصورة بإيدك أو لفّها بالماوس وشوف التفاصيل</div>
        </div>

        <section className="boox-product-info">
          <div className="boox-product-labels">
            {product.category_name_ar && <span className="boox-product-category">{product.category_name_ar}</span>}
            <span className="boox-product-condition">{getConditionLabel(product.condition)}</span>
            <span className={'boox-product-stock ' + (available ? 'is-available' : 'is-unavailable')}>
              <span />{available ? 'متاح حالياً' : 'غير متاح حالياً'}
            </span>
          </div>

          <h1 className="boox-product-title">{product.name}</h1>
          {shortDescription && <p className="boox-product-description">{shortDescription}</p>}

          <div className="boox-product-price-panel">
            {price !== null ? (
              <>
                <div className="boox-product-price-row">
                  <strong>{formatPrice(price)}</strong>
                  {product.original_price && product.original_price > price && <del>{formatPrice(product.original_price)}</del>}
                  {discount > 0 && <span className="boox-product-discount">وفر {discount}%</span>}
                </div>
                <p>السعر واضح قبل الطلب — من غير مفاجآت</p>
              </>
            ) : (
              <>
                <strong className="boox-product-ask-price">اسأل بوكس على السعر</strong>
                <p>ابعتلنا وهنرد عليك بأحدث سعر وتفاصيل الحالة</p>
              </>
            )}
          </div>

          {variants.length > 0 && (
            <div className="boox-product-variants">
              <div className="boox-product-section-heading"><h2>اختار النسخة اللي تناسبك</h2><span>{variants.length + 1} اختيار</span></div>
              <div className="boox-product-variant-list">
                <span className="boox-product-variant is-selected">
                  {product.color || 'اللون الحالي'} · {product.storage_size || product.storage || 'السعة الحالية'}
                  {typeof product.battery_health === 'number' ? ' · بطارية ' + product.battery_health + '%' : ''}
                </span>
                {variants.map((variant) => (
                  <Link key={variant.id} href={getStoreProductHref(variant)} className="boox-product-variant">
                    {variant.color || 'لون'} · {variant.storage_size || variant.storage || 'سعة'}
                    {typeof variant.battery_health === 'number' ? ' · بطارية ' + variant.battery_health + '%' : ''}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="boox-product-key-specs">
            <div className="boox-product-section-heading"><h2>المهم تعرفه</h2><span>على السريع</span></div>
            <div className="boox-product-spec-grid">
              {specs.slice(0, 6).map((item) => {
                const Icon = item.icon
                return (
                  <div className="boox-product-spec" key={item.label}>
                    <span className="boox-product-spec-icon"><Icon size={17} /></span>
                    <span className="boox-product-spec-copy"><small>{item.label}</small><strong>{item.value}</strong></span>
                  </div>
                )
              })}
              {warranty && <div className="boox-product-spec"><span className="boox-product-spec-icon"><ShieldCheck size={17} /></span><span className="boox-product-spec-copy"><small>الضمان</small><strong>{warranty}</strong></span></div>}
              {product.region && <div className="boox-product-spec"><span className="boox-product-spec-icon"><PackageCheck size={17} /></span><span className="boox-product-spec-copy"><small>النسخة</small><strong>{product.region}</strong></span></div>}
            </div>
          </div>

          {Array.isArray(product.highlights) && product.highlights.length > 0 && (
            <div className="boox-product-highlights">
              {product.highlights.slice(0, 3).map((item, index) => <span key={index}><Check size={15} />{item}</span>)}
            </div>
          )}

          <div className="boox-product-actions">
            <div className="boox-product-desktop-buy">
              {available && price !== null ? (
                <AddToCartBtn product={product} />
              ) : (
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className="boox-product-whatsapp">
                  <MessageCircle size={19} />{available ? 'اسأل بوكس عن السعر' : 'اسأل بوكس عن التوفر'}
                </a>
              )}
            </div>
            <div className="boox-product-secondary-actions">
              <ShareButton title={product.name} text={'شوف ' + product.name + ' من بوكس ستور'} />
              <a href={whatsappUrl} target="_blank" rel="noreferrer" className="boox-product-ask-link"><MessageCircle size={16} />اسأل عن المنتج</a>
              {product.category === 'iphone' && <Link href={'/trade?product=' + encodeURIComponent(product.slug) + '&name=' + encodeURIComponent(product.name)} className="boox-product-trade-link">بدّل جهازك القديم</Link>}
            </div>
          </div>

          <div className="boox-product-trust-row">
            {warranty && <span><ShieldCheck size={16} />ضمان {warranty}</span>}
            <span><Truck size={16} />تفاصيل التوصيل مع فريقنا</span>
            <span><Check size={16} />بيانات المنتج المعروضة</span>
          </div>
        </section>
      </div>

      {similar.length > 0 && (
        <section className="boox-product-related">
          <div className="boox-product-section-heading">
            <div><small>ممكن يعجبك كمان</small><h2>اختيارات تانية من بوكس</h2></div>
            <Link href="/products">شوف كل المنتجات <ArrowRight size={15} /></Link>
          </div>
          <div className="boox-product-related-grid">
            {similar.map((item) => <ProductCard key={item.id} p={item} />)}
          </div>
        </section>
      )}

      <div className="boox-product-mobile-dock">
        <div className="boox-product-mobile-price"><small>{price !== null ? 'سعر المنتج' : 'السعر'}</small><strong>{price !== null ? formatPrice(price) : 'اسأل بوكس'}</strong></div>
        {available && price !== null ? (
          <AddToCartBtn product={product} />
        ) : (
          <a href={whatsappUrl} target="_blank" rel="noreferrer" className="boox-product-whatsapp"><MessageCircle size={18} />اسأل بوكس</a>
        )}
      </div>
    </main>
  )
}
