'use client'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { usePathname, useRouter } from 'next/navigation'
import { Filter, Search, SlidersHorizontal, X, ChevronDown, Grid3X3, LayoutGrid } from 'lucide-react'
import ProductGrid from './ProductGrid'
import ModelSelector from './ModelSelector'
import { CONDITION_LABELS, STORAGE_OPTIONS, matchesSearch, toNumber } from '@/lib/products'
import { useProducts } from '@/hooks/useProducts'
import { isQuoteOnlyModelRow } from '@/lib/model-catalog'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import type { Category, Product, ProductCondition } from '@/types/database'

const CONDITION_OPTIONS = Object.entries(CONDITION_LABELS) as Array<[ProductCondition, string]>

const SORT_OPTIONS = [
  { value: 'newest', label: 'الأحدث أولاً' },
  { value: 'price_asc', label: 'السعر: من الأقل للأعلى' },
  { value: 'price_desc', label: 'السعر: من الأعلى للأقل' },
  { value: 'name', label: 'الاسم' },
] as const

const ENGLISH_CONDITIONS: Record<ProductCondition, string> = {
  new: 'New',
  like_new: 'Like new',
  good: 'Used · good',
  fair: 'Used · acceptable',
}

function parseList(value: string | null): string[] {
  if (!value) return []
  return value.split(',').map((item) => item.trim()).filter(Boolean)
}

export default function ProductsCatalog({ initialSearch = '', serverInitial }: { initialSearch?: string; serverInitial?: Product[] }) {
  const english = useSiteLanguage() === 'en'
  const resultsCountRef = useRef<HTMLSpanElement>(null)
  const previousResultsCount = useRef<number | null>(null)
  const router = useRouter()
  const pathname = usePathname()
  // Filter state starts from the server-rendered URL (so the catalog
  // prerenders with devices visible) and stays in sync with the URL on
  // every change. useSearchParams would force a client-only bailout.
  const [searchParams, setSearchParams] = useState(() => new URLSearchParams(initialSearch))
  const { products, error, refresh } = useProducts('', serverInitial)
  const [categories, setCategories] = useState<Category[]>([])
  const [sortBy, setSortBy] = useState<string>('newest')
  const [viewMode, setViewMode] = useState<'grid' | 'compact'>('grid')

  useEffect(() => {
    async function loadCategories() {
      const response = await fetch('/api/categories', { cache: 'no-store' })
      const payload = (await response.json()) as Category[] | { error?: string }
      if (response.ok && Array.isArray(payload)) {
        setCategories(payload)
      }
    }

    void loadCategories()
  }, [])

  const offersOnly = searchParams.get('offers') === '1'
  const activeCategory = searchParams.get('category') ?? ''
  const activeCondition = parseList(searchParams.get('condition'))
  const activeColors = parseList(searchParams.get('color'))
  const activeStorages = parseList(searchParams.get('storage'))
  const activeSearch = searchParams.get('search') ?? ''
  const activeMinPrice = Number(searchParams.get('min_price') ?? 0)
  // No max_price in the URL = price filter INACTIVE. Defaulting to a
  // fixed 250k hid every device above it (and all quote-only models)
  // on first load; the ceiling below expands with the real catalog.
  const maxPriceParam = searchParams.get('max_price')
  const activeMaxPrice = maxPriceParam === null ? null : Number(maxPriceParam)
  const activeBattery = Number(searchParams.get('battery_min') ?? 0)
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    category: true,
    condition: true,
    color: false,
    storage: true,
    price: false,
    battery: false,
  })

  const maxCatalogPrice = useMemo(() => {
    const prices = products.map((product) => toNumber(product.price) ?? 0)
    return Math.max(250000, ...prices)
  }, [products])
  const priceFilterActive = activeMinPrice > 0 || (activeMaxPrice !== null && activeMaxPrice < maxCatalogPrice)
  const sliderMaxPrice = activeMaxPrice === null ? maxCatalogPrice : Math.min(activeMaxPrice, maxCatalogPrice)

  const availableColors = useMemo(() => Array.from(new Set(products.filter((product) => !isQuoteOnlyModelRow(product)).map((product) => product.color))).filter(Boolean), [products])

  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString())

    if (!value) {
      params.delete(key)
    } else {
      params.set(key, value)
    }

    const next = params.toString()
    setSearchParams(params)
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false })
  }

  function toggleParamValue(key: string, value: string) {
    const current = parseList(searchParams.get(key))
    const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    setParam(key, next.length > 0 ? next.join(',') : null)
  }

  function clearAll() {
    setSearchParams(new URLSearchParams())
    router.replace(pathname, { scroll: false })
  }

  function toggleSection(key: string) {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      // Model entries (no unit facts) never match unit filters.
      const quoteOnlyModel = isQuoteOnlyModelRow(product)
      const unitFilterActive =
        offersOnly || activeCondition.length > 0 || activeColors.length > 0 ||
        activeStorages.length > 0 || activeBattery > 0 || priceFilterActive
      if (quoteOnlyModel && unitFilterActive) return false
      if (offersOnly && !(product.price !== null && product.original_price !== null && product.original_price > product.price)) return false
      if (activeCategory && product.category !== activeCategory) return false
      if (activeCondition.length > 0 && !(product.condition && activeCondition.includes(product.condition))) return false
      if (activeColors.length > 0 && !activeColors.includes(product.color)) return false
      if (activeStorages.length > 0 && !activeStorages.includes(product.storage_size)) return false
      if (product.price !== null && product.price < activeMinPrice) return false
      if (activeMaxPrice !== null && product.price !== null && product.price > activeMaxPrice) return false
      // An active price band excludes price-less (quote-only) rows.
      if (product.price === null && priceFilterActive) return false
      if ((product.battery_health ?? 0) < activeBattery) return false
      if (!matchesSearch(product, activeSearch.toLowerCase())) return false
      return true
    })

    // Sort
    switch (sortBy) {
      case 'price_asc':
        result = [...result].sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER))
        break
      case 'price_desc':
        result = [...result].sort((a, b) => (b.price ?? -1) - (a.price ?? -1))
        break
      case 'name':
        result = [...result].sort((a, b) => a.name.localeCompare(b.name, 'ar'))
        break
      default:
        break
    }

    return result
  }, [products, offersOnly, activeCategory, activeCondition, activeColors, activeStorages, activeMinPrice, activeMaxPrice, priceFilterActive, activeBattery, activeSearch, sortBy])

  useLayoutEffect(() => {
    const previous = previousResultsCount.current
    previousResultsCount.current = filteredProducts.length
    const node = resultsCountRef.current
    if (previous === null || previous === filteredProducts.length || !node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.fromTo(node, { scale: 0.96 }, { scale: 1, duration: 0.2, ease: 'power1.out', overwrite: true })
  }, [filteredProducts.length])

  const activeChips = [
    activeCategory
      ? {
          key: `category:${activeCategory}`,
          label: english
            ? categories.find((item) => item.slug === activeCategory)?.name_en ?? categories.find((item) => item.slug === activeCategory)?.name ?? activeCategory
            : categories.find((item) => item.slug === activeCategory)?.name_ar ?? activeCategory,
          onRemove: () => setParam('category', null),
        }
      : null,
    ...activeCondition.map((condition) => ({
      key: `condition:${condition}`,
      label: english ? ENGLISH_CONDITIONS[condition as ProductCondition] : CONDITION_LABELS[condition as ProductCondition],
      onRemove: () => toggleParamValue('condition', condition),
    })),
    ...activeColors.map((color) => ({
      key: `color:${color}`,
      label: color,
      onRemove: () => toggleParamValue('color', color),
    })),
    ...activeStorages.map((storage) => ({
      key: `storage:${storage}`,
      label: storage,
      onRemove: () => toggleParamValue('storage', storage),
    })),
    activeSearch
      ? {
          key: 'search',
          label: english ? `Search: ${activeSearch}` : `بحث: ${activeSearch}`,
          onRemove: () => setParam('search', null),
        }
      : null,
    priceFilterActive
      ? {
          key: 'price',
          label: english
            ? `Price: ${activeMinPrice.toLocaleString('en-US')} – ${sliderMaxPrice.toLocaleString('en-US')}`
            : `السعر: ${activeMinPrice.toLocaleString('ar-EG')} - ${sliderMaxPrice.toLocaleString('ar-EG')}`,
          onRemove: () => {
            setParam('min_price', null)
            setParam('max_price', null)
          },
        }
      : null,
    activeBattery > 0
      ? {
          key: 'battery',
          label: english ? `Battery +${activeBattery}%` : `البطارية +${activeBattery}%`,
          onRemove: () => setParam('battery_min', null),
        }
      : null,
  ].filter(Boolean) as Array<{ key: string; label: string; onRemove: () => void }>

  const FilterSection = ({ title, sectionKey, children }: { title: string; sectionKey: string; children: React.ReactNode }) => (
    <div className="catalog-filter-section">
      <button
        className="catalog-filter-header"
        onClick={() => toggleSection(sectionKey)}
      >
        <span>{title}</span>
        <ChevronDown size={16} className={`catalog-filter-chevron ${expandedSections[sectionKey] ? 'open' : ''}`} />
      </button>
      {expandedSections[sectionKey] && <div className="catalog-filter-body">{children}</div>}
    </div>
  )

  const FilterPanel = ({ mobile = false }: { mobile?: boolean }) => (
    <div className={`catalog-filters-inner ${mobile ? 'mobile' : ''}`}>
      {/* Search */}
      <div className="catalog-search-box">
        <Search size={16} className="catalog-search-icon" />
        <input
          value={activeSearch}
          onChange={(event) => setParam('search', event.target.value || null)}
          placeholder={english ? 'Search for a device…' : 'ابحث عن منتج...'}
          className="catalog-search-input"
        />
        {activeSearch && (
          <button onClick={() => setParam('search', null)} className="catalog-search-clear">
            <X size={14} />
          </button>
        )}
      </div>

      {/* Category */}
      <FilterSection title={english ? 'Category' : 'القسم'} sectionKey="category">
        <div className="catalog-filter-chips">
          <button
            className={`catalog-chip ${!activeCategory ? 'active' : ''}`}
            onClick={() => setParam('category', null)}
          >
            {english ? 'All' : 'الكل'}
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              className={`catalog-chip ${activeCategory === category.slug ? 'active' : ''}`}
              onClick={() => setParam('category', activeCategory === category.slug ? null : category.slug)}
            >
              {english ? category.name_en ?? category.name : category.name_ar ?? category.name}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* Condition */}
      <FilterSection title={english ? 'Condition' : 'الحالة'} sectionKey="condition">
        <div className="catalog-filter-checks">
          {CONDITION_OPTIONS.map(([value, label]) => (
            <label key={value} className="catalog-check-label">
              <input
                type="checkbox"
                checked={activeCondition.includes(value)}
                onChange={() => toggleParamValue('condition', value)}
                className="catalog-check-input"
              />
              <span className="catalog-check-box" />
              <span>{english ? ENGLISH_CONDITIONS[value] : label}</span>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Storage */}
      <FilterSection title={english ? 'Storage' : 'السعة'} sectionKey="storage">
        <div className="catalog-filter-chips compact">
          {STORAGE_OPTIONS.map((storage) => (
            <button
              key={storage}
              className={`catalog-chip ${activeStorages.includes(storage) ? 'active' : ''}`}
              onClick={() => toggleParamValue('storage', storage)}
            >
              {storage}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* Color */}
      <FilterSection title={english ? 'Colour' : 'اللون'} sectionKey="color">
        <div className="catalog-filter-chips compact">
          {availableColors.map((color) => (
            <button
              key={color}
              className={`catalog-chip ${activeColors.includes(color) ? 'active' : ''}`}
              onClick={() => toggleParamValue('color', color)}
            >
              {color}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* Price Range */}
      <FilterSection title={english ? 'Price' : 'السعر'} sectionKey="price">
        <div className="catalog-range-section">
          <div className="catalog-range-labels">
            <span>{activeMinPrice.toLocaleString(english ? 'en-US' : 'ar-EG')} {english ? 'EGP' : 'ج'}</span>
            <span>{sliderMaxPrice.toLocaleString(english ? 'en-US' : 'ar-EG')} {english ? 'EGP' : 'ج'}</span>
          </div>
          <input type="range" min={0} max={maxCatalogPrice} step={1000} value={activeMinPrice} onChange={(event) => setParam('min_price', event.target.value)} className="catalog-range" />
          <input type="range" min={0} max={maxCatalogPrice} step={1000} value={sliderMaxPrice} onChange={(event) => setParam('max_price', Number(event.target.value) >= maxCatalogPrice ? null : event.target.value)} className="catalog-range" />
        </div>
      </FilterSection>

      {/* Battery */}
      <FilterSection title={english ? 'Battery health' : 'صحة البطارية'} sectionKey="battery">
        <div className="catalog-range-section">
          <div className="catalog-range-labels">
            <span>{english ? 'Minimum' : 'الحد الأدنى'}</span>
            <span className="catalog-range-value">{activeBattery}%</span>
          </div>
          <input type="range" min={0} max={100} step={1} value={activeBattery} onChange={(event) => setParam('battery_min', event.target.value === '0' ? null : event.target.value)} className="catalog-range" />
        </div>
      </FilterSection>

      {/* Clear */}
      {activeChips.length > 0 && (
        <button onClick={clearAll} className="catalog-clear-btn">
          <X size={14} />
          {english ? 'Clear all filters' : 'مسح جميع الفلاتر'}
        </button>
      )}
    </div>
  )

  return (
    <div className="catalog-page" dir={english ? 'ltr' : 'rtl'}>
      {/* ── Hero Banner ── */}
      <div className="catalog-hero">
        <div className="catalog-hero-bg" />
        <div className="catalog-hero-content">
          <p className="catalog-hero-eyebrow">BOOX STORE <span>—</span> APPLE DEVICES</p>
          <h1 className="catalog-hero-title">
            {english ? <>Find the right device<br /><span className="catalog-hero-accent">your way.</span></> : <>ابحث عن جهازك<br /><span className="catalog-hero-accent">بطريقتك.</span></>}
          </h1>
          <p className="catalog-hero-subtitle">
            {english ? 'Compare models by type, condition, storage and price.' : 'قارن الموديلات حسب النوع والحالة والسعة والسعر.'}
          </p>
          {products.length > 0 && (
          <div className="catalog-hero-stats">
            <div className="catalog-stat">
              <span className="catalog-stat-num">{products.length}</span>
              <span className="catalog-stat-label">{english ? 'models in catalogue' : 'موديل في الكتالوج'}</span>
            </div>
            {categories.length > 0 && <>
            <div className="catalog-stat-divider" />
            <div className="catalog-stat">
              <span className="catalog-stat-num">{categories.length}</span>
              <span className="catalog-stat-label">{english ? 'categories' : 'فئة'}</span>
            </div>
            </>}
          </div>
          )}
        </div>
      </div>

      <div className="catalog-container">
        <ModelSelector products={products} />
        {/* ── Toolbar ── */}
        <div className="catalog-toolbar">
          <div className="catalog-toolbar-right">
            <span ref={resultsCountRef} className="catalog-results-count">
              {english ? `${filteredProducts.length} devices` : `${filteredProducts.length} منتج`}
            </span>
            {activeChips.length > 0 && (
              <div className="catalog-active-chips">
                {activeChips.map((chip) => (
                  <button key={chip.key} onClick={chip.onRemove} className="catalog-active-chip">
                    {chip.label}
                    <X size={12} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="catalog-toolbar-left">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="catalog-sort-select"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{english ? ({ newest: 'Newest first', price_asc: 'Price: low to high', price_desc: 'Price: high to low', name: 'Name' } as const)[opt.value] : opt.label}</option>
              ))}
            </select>
            <div className="catalog-view-toggle">
              <button
                className={`catalog-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                className={`catalog-view-btn ${viewMode === 'compact' ? 'active' : ''}`}
                onClick={() => setViewMode('compact')}
              >
                <Grid3X3 size={16} />
              </button>
            </div>
            <button
              onClick={() => setIsMobileFiltersOpen(true)}
              className="catalog-mobile-filter-btn"
            >
              <SlidersHorizontal size={16} />
              {english ? 'Filters' : 'فلترة'}
            </button>
          </div>
        </div>

        {/* ── Main Layout ── */}
        <div className="catalog-layout">
          {/* Sidebar Filters */}
          <aside className="catalog-sidebar">
            <div className="catalog-sidebar-header">
              <Filter size={18} className="catalog-sidebar-icon" />
              <span>{english ? 'Filter devices' : 'تصفية المنتجات'}</span>
            </div>
            <FilterPanel />
          </aside>

          {/* Products Area */}
          <div className={`catalog-products ${viewMode === 'compact' ? 'compact-view' : ''}`}>
            {error && products.length === 0 ? <div className="catalog-load-error" role="alert"><h3>{english ? 'We couldn’t load devices right now' : 'مش قادرين نحمّل المنتجات دلوقتي'}</h3><p>{english ? 'Please try again shortly.' : 'جرّب تاني بعد شوية.'}</p><button type="button" onClick={() => void refresh()}>{english ? 'Try again' : 'إعادة المحاولة'}</button></div> : <ProductGrid products={filteredProducts as Product[]} />}
          </div>
        </div>
      </div>

      {/* ── Mobile Filters Drawer ── */}
      {isMobileFiltersOpen && (
        <div className="catalog-mobile-overlay" onClick={() => setIsMobileFiltersOpen(false)}>
          <div className="catalog-mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="catalog-mobile-drawer-header">
              <div className="catalog-mobile-drawer-title">
                <SlidersHorizontal size={18} />
                <span>{english ? 'Filter devices' : 'تصفية المنتجات'}</span>
              </div>
              <button onClick={() => setIsMobileFiltersOpen(false)} className="catalog-mobile-close">
                <X size={20} />
              </button>
            </div>
            <div className="catalog-mobile-drawer-body">
              <FilterPanel mobile />
            </div>
            <div className="catalog-mobile-drawer-footer">
              <button
                onClick={() => setIsMobileFiltersOpen(false)}
                className="catalog-mobile-apply"
              >
                {english ? `Show ${filteredProducts.length} devices` : `عرض ${filteredProducts.length} منتج`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
