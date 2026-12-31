'use client'
import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { buildWhatsAppUrl, getConditionLabel, getStoreProductHref, shownPrice } from '@/lib/products'
import type { Product } from '@/types/database'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, MessageCircle, PackageCheck, Repeat2, ShoppingBag } from 'lucide-react'
import { useProducts } from '@/hooks/useProducts'
import ProductCard from '@/components/ProductCard'
import ProductVariants from '@/components/products/ProductVariants'
import ProductFacts from '@/components/products/ProductFacts'
import ProductStage from '@/components/products/ProductStage'
import { getLocalProductImage, getLocalProductGallery } from '@/lib/local-product-images'

export default function ProductPage() {
  const [english, setEnglish] = useState(false)
  useEffect(() => {
    const sync = () => setEnglish(window.localStorage.getItem('boox-language') === 'en')
    sync()
    window.addEventListener('boox-language-change', sync)
    return () => window.removeEventListener('boox-language-change', sync)
  }, [])
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const identifier = params.id
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'specs' | 'trade'>('specs')

  // Trade form states
  const [oldDevice, setOldDevice] = useState('')
  const [oldStorage, setOldStorage] = useState('128GB')
  const [oldCondition, setOldCondition] = useState('like_new')
  const [oldBattery, setOldBattery] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')

  // Fetch all products for similar items
  const { products: allProducts } = useProducts()

  const otherProducts = useMemo(() => {
    if (!product) return []
    return allProducts
      .filter((p) => p.id !== product.id && p.is_visible && p.is_available)
      .slice(0, 3)
  }, [allProducts, product])

  const conditionOptions = [
    { value: 'new', label: 'جديد' },
    { value: 'like_new', label: 'كسر زيرو (ممتاز)' },
    { value: 'good', label: 'مستعمل (حالة جيدة)' },
    { value: 'fair', label: 'مستعمل (به خدوش)' }
  ]

  const handleTradeSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!oldDevice.trim()) {
      alert('يرجى كتابة اسم وموديل جهازك القديم')
      return
    }
    const phone = process.env.NEXT_PUBLIC_WHATSAPP || '201113614021'
    const tradePrice = product ? shownPrice(product) : null
    const targetProductPrice = tradePrice !== null
      ? `${tradePrice.toLocaleString(english ? 'en-US' : 'ar-EG')} جنيه`
      : 'اسأل على السعر'

    const conditionText = conditionOptions.find(o => o.value === oldCondition)?.label || oldCondition

    const lines = [
      '🔄 *طلب استبدال جهاز - Boox Store*',
      '',
      '🛒 *المنتج الجديد المطلوب:*',
      `- *الاسم:* ${product?.name}`,
      `- *الموديل:* ${product?.device_model || product?.model || '—'}`,
      `- *السعة:* ${product?.storage_size || product?.storage || '—'}`,
      `- *اللون:* ${product?.color || '—'}`,
      `- *السعر:* ${targetProductPrice}`,
      '',
      '📱 *بيانات جهازي القديم للاستبدال:*',
      `- *اسم وموديل الجهاز:* ${oldDevice.trim()}`,
      `- *السعة:* ${oldStorage}`,
      `- *حالة الجهاز:* ${conditionText}`,
      `- *صحة البطارية:* ${oldBattery.trim() ? oldBattery.trim() + '%' : 'غير محدد'}`,
      `- *اسم العميل:* ${customerName.trim() ? customerName.trim() : 'غير محدد'}`,
      `- *رقم الهاتف للتواصل:* ${customerPhone.trim() ? customerPhone.trim() : 'غير محدد'}`,
      '',
      '💬 *أريد فحص جهازي القديم ومعرفة قيمة التقييم وفارق السعر لإتمام الاستبدال.*'
    ]

    const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`
    window.open(whatsappUrl, '_blank')
  }

  useEffect(() => {
    async function loadProduct() {
      try {
        const response = await fetch(`/api/products/${identifier}`, { cache: 'no-store' })
        const payload = (await response.json()) as Product | { error?: string }

        if (!response.ok || Array.isArray(payload) || ('error' in payload && typeof payload.error !== 'undefined')) {
          setError(!Array.isArray(payload) && 'error' in payload ? payload.error ?? 'المنتج غير موجود' : 'المنتج غير موجود')
          setProduct(null)
          return
        }

        setProduct(payload as Product)
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : 'المنتج غير موجود')
      } finally {
        setLoading(false)
      }
    }

    void loadProduct()
  }, [identifier])

  const productImages = useMemo(() => {
    const localImage = product && getLocalProductImage(product)
    const gallery = product ? getLocalProductGallery(product) : []
    const storedImages = (product?.images ?? []).filter(image => !gallery.length || !image.includes('iphone-17-pro-max-orange-1.webp'))
    return Array.from(new Set([localImage, ...gallery, ...storedImages].filter((image): image is string => Boolean(image))))
  }, [product])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center text-white text-xl" dir="rtl">
        جاري تحميل المنتج...
      </div>
    )
  }

  if (!product || error) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex flex-col items-center justify-center text-white gap-4 px-4 text-center" dir="rtl">
        <div className="text-5xl">⌁</div>
        <div className="text-2xl font-bold">المنتج غير موجود</div>
        <p className="text-gray-400">{error ?? 'الرابط غير صالح أو المنتج غير متاح حاليًا.'}</p>
        <button
          onClick={() => router.push('/products')}
          className="rounded-xl bg-[var(--neon-cyan)] px-5 py-3 font-bold text-black"
        >
          رجوع للمنتجات
        </button>
      </div>
    )
  }

  const colors: Record<string, string> = {
    orange: '#ef813f', 'cosmic orange': '#ef813f', 'برتقالي': '#ef813f',
    black: '#757b89', 'أسود': '#757b89', silver: '#a8b4c7', 'فضي': '#a8b4c7',
    burgundy: '#ae546b', 'برغندي': '#ae546b', blue: '#648dd2', 'أزرق': '#648dd2',
    'deep blue': '#648dd2', pink: '#d78ba8', 'وردي': '#d78ba8',
  }
  const accent = colors[(product.color || '').trim().toLowerCase()] || '#8194b4'
  const publicPrice = shownPrice(product)
  const hasPrice = publicPrice !== null
  const condition = product.condition
    ? english
      ? ({ new: 'New', like_new: 'Like new', good: 'Used · good', fair: 'Used · fair' }[product.condition])
      : getConditionLabel(product.condition)
    : null
  const colorLabel = english ? product.color : ({
    orange: 'برتقالي', 'cosmic orange': 'برتقالي كوني', black: 'أسود', silver: 'فضي',
    burgundy: 'برغندي', blue: 'أزرق', pink: 'وردي',
  }[product.color?.toLowerCase()] || product.color)
  return (
    <div className="boox-product-page boox-detail-v2" dir={english ? 'ltr' : 'rtl'}
      style={{ '--product-accent': accent } as React.CSSProperties}>
      <div className="boox-detail-shell">
        <nav className="boox-crumbs" aria-label={english ? 'Breadcrumb' : 'مسار الصفحة'}>
          <Link href="/">{english ? 'Home' : 'الرئيسية'}</Link>
          {english ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          <Link href="/products">{english ? 'Devices' : 'الأجهزة'}</Link>
          {english ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          <span aria-current="page" dir="auto">{product.device_model || product.name}</span>
        </nav>
        <div className="boox-detail-hero">
          <section className="boox-detail-gallery">
            <ProductStage key={product.id} images={productImages} name={product.name} english={english} />
          </section>
          <section className="boox-detail-summary" aria-labelledby="product-title">
            <div className="boox-detail-eyebrow"><span className="boox-detail-dot" />{english ? 'BOOX STORE / DEVICE' : 'بوكس ستور / الأجهزة'}</div>
            <h1 id="product-title" dir="auto">{product.device_model || product.name}</h1>
            <div className="boox-detail-tags">
              {condition && <span>{condition}</span>}
              <span className={product.in_stock ? 'is-available' : 'is-unavailable'}><i />{product.in_stock ? (english ? 'In stock' : 'متاح الآن') : (english ? 'Out of stock' : 'غير متاح حاليًا')}</span>
            </div>
            <div className="boox-detail-selection">
              {colorLabel && <div><small>{english ? 'Colour' : 'اللون'}</small><strong><i style={{ background: accent }} />{colorLabel}</strong></div>}
              {(product.storage_size || product.storage) && <div><small>{english ? 'Storage' : 'السعة'}</small><strong dir="ltr">{product.storage_size || product.storage}</strong></div>}
            </div>
            <div className="boox-detail-price">
              <span>{english ? 'Price' : 'السعر'}</span>
              {hasPrice && publicPrice !== null ? <><strong>{publicPrice.toLocaleString(english ? 'en-US' : 'ar-EG')} <small>{english ? 'EGP' : 'ج.م'}</small></strong>
                {product.original_price && publicPrice !== null && product.original_price > publicPrice ? <del>{product.original_price.toLocaleString(english ? 'en-US' : 'ar-EG')} {english ? 'EGP' : 'ج.م'}</del> : null}</>
                : <strong className="boox-quote-price">{english ? 'Request a quote' : 'اسأل عن السعر'}</strong>}
            </div>
            <div className="boox-detail-actions">
              <a className="boox-contact-action" href={buildWhatsAppUrl(product)} target="_blank" rel="noreferrer">
                <MessageCircle size={20} />{english ? 'Ask on WhatsApp' : 'اسألنا على واتساب'}
                {english ? <ArrowRight size={17} /> : <ArrowLeft size={17} />}
              </a>
              {product.category === 'iphone' && <button type="button" className="boox-trade-action" onClick={() => {
                setActiveTab('trade')
                document.getElementById('trade-request')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}><Repeat2 size={19} />{english ? 'Trade in your device' : 'استبدل جهازك القديم'}</button>}
            </div>
            <ProductVariants product={product} products={allProducts} english={english} onSelect={variant => {
              setProduct(variant)
              router.push(getStoreProductHref(variant), { scroll: false })
            }} />
            {(product.short_description || product.description) && <p className="boox-product-description">{product.short_description || product.description}</p>}
          </section>
        </div>
        <div className="boox-detail-information">
          <ProductFacts product={product} english={english} />
        </div>
        {product.category === 'iphone' && <section id="trade-request" className="boox-trade-section">
          <button type="button" className="boox-trade-action" aria-expanded={activeTab === 'trade'} onClick={() => setActiveTab(activeTab === 'trade' ? 'specs' : 'trade')}>
            <Repeat2 size={19} />{english ? 'Trade-in request' : 'طلب استبدال جهازك'}
          </button>
          {activeTab === 'trade' && (
                <form onSubmit={handleTradeSubmit} className="bg-gradient-to-br from-orange-500/10 via-transparent to-transparent rounded-3xl p-6 border border-orange-500/15 flex flex-col gap-5">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl animate-bounce">🔄</span>
                    <div className="flex flex-col">
                      <span className="text-base font-black text-orange-300 leading-tight">استبدال جهازك القديم فوريًا</span>
                      <span className="text-xs text-gray-400">ادخل بيانات جهازك القديم للاستبدال مع الهاتف الذي تتصفحه الآن</span>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 text-right">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                        📱 اسم وموديل جهازك القديم *
                      </label>
                      <input
                        type="text"
                        required
                        value={oldDevice}
                        onChange={(e) => setOldDevice(e.target.value)}
                        placeholder="مثال: iPhone 13 Pro Max"
                        className="bg-white/[0.02] border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30 transition-all duration-300 text-right"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                        💾 سعة التخزين الحالي القديم *
                      </label>
                      <select
                        value={oldStorage}
                        onChange={(e) => setOldStorage(e.target.value)}
                        className="bg-[#0f141c] border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30 transition-all duration-300 text-right"
                      >
                        <option value="64GB">64 جيجابايت</option>
                        <option value="128GB">128 جيجابايت</option>
                        <option value="256GB">256 جيجابايت</option>
                        <option value="512GB">512 جيجابايت</option>
                        <option value="1TB">1 تيرا بايت</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                        🔋 نسبة صحة البطارية % (اختياري)
                      </label>
                      <input
                        type="text"
                        value={oldBattery}
                        onChange={(e) => setOldBattery(e.target.value)}
                        placeholder="مثال: 85"
                        className="bg-white/[0.02] border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30 transition-all duration-300 text-right"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                        👤 اسمك الكريم (اختياري)
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="مثال: أحمد محمد"
                        className="bg-white/[0.02] border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30 transition-all duration-300 text-right"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 text-right">
                    <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                      📞 رقم هاتف للتواصل (اختياري)
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="مثال: 01111222333"
                      className="bg-white/[0.02] border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30 transition-all duration-300 text-right"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 text-right">
                    <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                      حالة جهازك الحالي القديم *
                    </label>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3">
                      {conditionOptions.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setOldCondition(opt.value)}
                          className={`p-3 rounded-2xl border text-center transition-all duration-300 text-xs font-semibold flex items-center justify-center ${
                            oldCondition === opt.value
                              ? 'bg-orange-500/10 border-orange-500 text-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.15)] font-bold scale-[1.02]'
                              : 'bg-white/[0.01] border-white/5 text-gray-400 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-4 text-center font-black text-white bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 rounded-2xl shadow-[0_4px_25px_rgba(249,115,22,0.25)] transition duration-300 hover:-translate-y-0.5 text-sm flex items-center justify-center gap-2"
                  >
                    أرسل طلب الاستبدال لـ بوكس ستور عبر واتساب 🔄
                  </button>
                </form>
          )}
        </section>}
        {/* Other Products Section */}
        {otherProducts.length > 0 && (
          <section className="boox-related" dir={english ? "ltr" : "rtl"}>
            <div className="boox-related-heading">
              <h2 className="boox-related-title">
                {english ? 'More to explore' : 'أجهزة ممكن تعجبك'}
              </h2>
              <Link
                href="/products"
                className="boox-related-link"
              >
                {english ? 'All devices' : 'كل الأجهزة'}
              </Link>
            </div>

            <div className="products-grid">
              {otherProducts.map((p, idx) => (
                <ProductCard key={p.id} p={p} index={idx} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
