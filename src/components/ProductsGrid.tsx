'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { SlidersHorizontal, X } from 'lucide-react'
import { useProducts } from '@/hooks/useProducts'
import ProductCard from './ProductCard'
import type { Product } from '@/types/database'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

type SearchEvent = Event & { detail?: string }
type SortOrder = 'newest' | 'price-asc' | 'price-desc'

const visiblePrice = (product: Product): number | null =>
  product.condition === 'new' && !product.price_on_inquiry && !product.price_hidden
    ? product.price
    : null

export default function ProductsGrid() {
  const { products, loading, error, refresh } = useProducts()
  const reduceMotion = useReducedMotion() === true
  const language = useSiteLanguage()
  const en = language === 'en'
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [condition, setCondition] = useState('all')
  const [storage, setStorage] = useState('all')
  const [maxPrice, setMaxPrice] = useState<number | null>(null)
  const [sort, setSort] = useState<SortOrder>('newest')
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    const onCategory = (event: Event) => setCategory((event as SearchEvent).detail || 'all')
    const onSearch = (event: Event) => setSearch((event as SearchEvent).detail || '')
    window.addEventListener('boox-category', onCategory)
    window.addEventListener('boox-search', onSearch)
    return () => {
      window.removeEventListener('boox-category', onCategory)
      window.removeEventListener('boox-search', onSearch)
    }
  }, [])

  const storages = useMemo(
    () => [...new Set(products.map((product) => product.storage_size).filter(Boolean))].sort(),
    [products],
  )
  const pricedProducts = products.map(visiblePrice).filter((price): price is number => price !== null)
  const priceCeiling = pricedProducts.length ? Math.max(...pricedProducts) : 0

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    return products.filter((product) => {
      const haystack = [product.name, product.device_model, product.description ?? '', product.color, product.storage_size]
        .join(' ').toLocaleLowerCase()
      const price = visiblePrice(product)
      return (category === 'all' || product.category === category)
        && (!term || haystack.includes(term))
        && (condition === 'all' || (condition === 'like_new'
          ? product.condition !== 'new'
          : product.condition === condition))
        && (storage === 'all' || product.storage_size === storage)
        && (maxPrice === null || price === null || price <= maxPrice)
    }).sort((a, b) => {
      if (sort === 'price-asc') return (visiblePrice(a) ?? Number.MAX_SAFE_INTEGER) - (visiblePrice(b) ?? Number.MAX_SAFE_INTEGER)
      if (sort === 'price-desc') return (visiblePrice(b) ?? -1) - (visiblePrice(a) ?? -1)
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }, [category, condition, maxPrice, products, search, sort, storage])

  useEffect(() => {
    if (!loading) window.dispatchEvent(new CustomEvent('boox-stats', { detail: products.filter((p) => p.is_available && p.is_visible).length }))
  }, [loading, products])

  const clearFilters = () => {
    setCondition('all')
    setStorage('all')
    setMaxPrice(null)
    setSort('newest')
  }

  const filters = (
    <div className="boox-filter-controls">
      <label className="boox-filter-field">
        <span>{en ? 'Condition' : 'الحالة'}</span>
        <select value={condition} onChange={(event) => setCondition(event.target.value)}>
          <option value="all">{en ? 'All conditions' : 'كل الحالات'}</option>
          <option value="new">{en ? 'New' : 'جديد'}</option>
          <option value="like_new">{en ? 'Like new' : 'كسر زيرو'}</option>
        </select>
      </label>
      <label className="boox-filter-field">
        <span>{en ? 'Storage' : 'السعة'}</span>
        <select value={storage} onChange={(event) => setStorage(event.target.value)}>
          <option value="all">{en ? 'All storage' : 'كل السعات'}</option>
          {storages.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>
      {priceCeiling > 0 && <label className="boox-filter-field boox-price-filter">
        <span>{en ? 'Maximum listed price' : 'أعلى سعر ظاهر'}: {maxPrice?.toLocaleString(en ? 'en-US' : 'ar-EG') ?? (en ? 'All' : 'الكل')} {en ? 'EGP' : 'ج.م'}</span>
        <input type="range" min="0" max={priceCeiling} step={Math.max(1, Math.round(priceCeiling / 100))} value={maxPrice ?? priceCeiling} onChange={(event) => setMaxPrice(Number(event.target.value) >= priceCeiling ? null : Number(event.target.value))} />
      </label>}
      <label className="boox-filter-field">
        <span>{en ? 'Sort' : 'الترتيب'}</span>
        <select value={sort} onChange={(event) => setSort(event.target.value as SortOrder)}>
          <option value="newest">{en ? 'Newest' : 'الأحدث'}</option>
          <option value="price-asc">{en ? 'Price: low to high' : 'السعر من الأقل'}</option>
          <option value="price-desc">{en ? 'Price: high to low' : 'السعر من الأعلى'}</option>
        </select>
      </label>
      <button className="boox-filter-clear" type="button" onClick={clearFilters}>{en ? 'Clear filters' : 'مسح الفلاتر'}</button>
    </div>
  )

  return (
    <section id="products" className="boox-catalog boox-shell" dir={en ? 'ltr' : 'rtl'} aria-labelledby="catalog-title">
      <div className="boox-catalog-heading">
        <div><h2 id="catalog-title">{en ? 'Devices' : 'الأجهزة'}</h2><p>{en ? 'Choose the right device for you' : 'اختر الجهاز المناسب لك'}</p></div>
        <span className="boox-result-count" aria-live="polite">{filtered.length} {en ? 'products' : 'منتج'}</span>
      </div>
      <div className="boox-catalog-toolbar">
        <div className="boox-category-chips">
          {[{ id: 'all', label: en ? 'All' : 'الكل' }, ...[...new Set(products.map((product) => product.category).filter(Boolean))].map((id) => ({ id, label: en ? id : (products.find((product) => product.category === id)?.category_name_ar || id) }))].map((item) => (
            <button key={item.id} type="button" aria-pressed={category === item.id} className={category === item.id ? 'is-active' : ''} onClick={() => setCategory(item.id)}>{item.label}</button>
          ))}
        </div>
        <button type="button" className="boox-filter-toggle" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={17} /> {en ? 'Filter' : 'تصفية'}</button>
      </div>
      <div className="boox-desktop-filters">{filters}</div>
      {loading ? <p className="boox-catalog-message" role="status">{en ? 'Loading products' : 'جارٍ تحميل المنتجات'}</p>
        : error ? <div className="boox-catalog-message" role="alert">
          <p>{en ? 'Products are temporarily unavailable' : 'تعذر تحميل المنتجات حالياً'}</p>
          <button type="button" className="boox-filter-clear" onClick={() => void refresh()}>{en ? 'Try again' : 'إعادة المحاولة'}</button>
        </div>
        : filtered.length === 0 ? <p className="boox-catalog-message">{en ? 'No matching products. Try changing the filters.' : 'لا توجد منتجات مطابقة. جرّب تعديل الفلاتر.'}</p>
        : <motion.div layout={!reduceMotion} className="products-grid boox-product-grid">
          <AnimatePresence mode="popLayout">
            {filtered.map((product) => <motion.div key={product.id} layout={!reduceMotion} initial={reduceMotion ? false : { opacity: 0, scale: .98 }} animate={{ opacity: 1, scale: 1 }} exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: .98 }} transition={{ duration: reduceMotion ? 0 : .18 }}><ProductCard p={product} /></motion.div>)}
          </AnimatePresence>
        </motion.div>}
      <AnimatePresence>
        {filtersOpen && <motion.div className="boox-filter-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setFiltersOpen(false) }}>
          <motion.section className="boox-filter-sheet" role="dialog" aria-modal="true" aria-labelledby="filter-title" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}>
            <header><h2 id="filter-title">{en ? 'Filter products' : 'تصفية المنتجات'}</h2><button type="button" onClick={() => setFiltersOpen(false)} aria-label={en ? 'Close filters' : 'إغلاق الفلاتر'}><X /></button></header>
            {filters}<button type="button" className="boox-primary-action" onClick={() => setFiltersOpen(false)}>{en ? `Show ${filtered.length} products` : `عرض ${filtered.length} منتج`}</button>
          </motion.section>
        </motion.div>}
      </AnimatePresence>
    </section>
  )
}
