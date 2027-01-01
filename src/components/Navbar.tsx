'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { Moon, Search, Sun, UserRound, X } from 'lucide-react'
import CartButton from '@/components/cart/CartButton'
import type { Product } from '@/types/database'
import { getStoreProductHref } from '@/lib/products'

const CartDrawer = dynamic(() => import('@/components/cart/CartDrawer'), { ssr: false })

function visiblePrice(product: Product): number | null {
  if (product.condition !== 'new' || product.price_on_inquiry || product.price === null) return null
  if (product.price_hidden) return null
  return product.price
}

export default function Navbar() {
  const [expanded, setExpanded] = useState(false)
  const [searchValue, setSearchValue] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [language, setLanguage] = useState<'ar' | 'en'>('ar')
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const searchProductsLoaded = useRef(false)
  const searchProductsLoading = useRef(false)

  useEffect(() => {
    const storedTheme = window.localStorage.getItem('boox-theme')
    const initialTheme = storedTheme === 'light' ? 'light' : 'dark'
    setTheme(initialTheme)
    document.documentElement.dataset.theme = initialTheme
    const initialLanguage = window.localStorage.getItem('boox-language') === 'en' ? 'en' : 'ar'
    setLanguage(initialLanguage)
    document.documentElement.lang = initialLanguage
    document.documentElement.dir = initialLanguage === 'ar' ? 'rtl' : 'ltr'
  }, [])

  async function loadSearchProducts() {
    if (searchProductsLoaded.current || searchProductsLoading.current) return
    searchProductsLoading.current = true
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 8_000)
    try {
      const response = await fetch('/api/products?limit=50', {
        signal: controller.signal,
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) return
      const data: unknown = await response.json()
      if (Array.isArray(data)) {
        setProducts(data as Product[])
        searchProductsLoaded.current = true
      }
    } catch {
      // Suggestions are optional; the full product catalog remains usable.
    } finally {
      window.clearTimeout(timeout)
      searchProductsLoading.current = false
    }
  }

  const term = searchValue.trim().toLocaleLowerCase()
  const suggestions = term
    ? products.filter((product) =>
        product.name?.toLocaleLowerCase().includes(term) || product.slug?.toLocaleLowerCase().includes(term),
      ).slice(0, 5)
    : []

  function updateSearch(value: string) {
    setSearchValue(value)
    window.dispatchEvent(new CustomEvent('boox-search', { detail: value.toLocaleLowerCase() }))
  }

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    document.documentElement.dataset.theme = nextTheme
    window.localStorage.setItem('boox-theme', nextTheme)
  }

  function toggleLanguage() {
    const nextLanguage = language === 'ar' ? 'en' : 'ar'
    setLanguage(nextLanguage)
    window.localStorage.setItem('boox-language', nextLanguage)
    document.documentElement.lang = nextLanguage
    document.documentElement.dir = nextLanguage === 'ar' ? 'rtl' : 'ltr'
    window.dispatchEvent(new CustomEvent('boox-language-change', { detail: nextLanguage }))
  }

  function openSearch() {
    setExpanded(true)
    void loadSearchProducts()
    window.requestAnimationFrame(() => inputRef.current?.focus())
  }

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setExpanded(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [searchValue])

  return (
    <>
      <div className="boox-dynamic-island" aria-hidden="true">
        <span className="boox-dynamic-island-camera" />
        <span className="boox-dynamic-island-status" />
      </div>
      <header className="boox-header">
        <div className="boox-header-inner">
          <Link href="/" className="boox-brand" aria-label="بوكس ستور، الرئيسية">
            <Image
              src="/assets/boox-store-logo-neon.png"
              alt="بوكس ستور"
              width={48}
              height={48}
              priority
              className="boox-brand-logo"
            />
            <span>بوكس ستور</span>
          </Link>

          <div
            className={`boox-search${expanded ? ' is-expanded' : ''}`}
            ref={wrapperRef}
            role="search"
            aria-label={language === 'ar' ? 'بحث المنتجات' : 'Product search'}
          >
            {!expanded ? (
              <button
                type="button"
                className="boox-island-trigger"
                onClick={openSearch}
                aria-expanded={false}
                aria-label={language === 'ar' ? 'افتح البحث' : 'Open search'}
              >
                <Search size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>{language === 'ar' ? 'ابحث عن جهاز أو موديل' : 'Search devices and models'}</span>
              </button>
            ) : (
              <div className="boox-search-expanded">
                <Search size={18} aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="search"
                  value={searchValue}
                  onChange={(event) => updateSearch(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      updateSearch('')
                      setExpanded(false)
                    }
                  }}
                  placeholder={language === 'ar' ? 'اسم الجهاز أو الموديل' : 'Device or model name'}
                  aria-label={language === 'ar' ? 'اسم الجهاز أو الموديل' : 'Device or model name'}
                  autoComplete="off"
                />
                {searchValue && (
                  <button
                    type="button"
                    aria-label={language === 'ar' ? 'امسح البحث' : 'Clear search'}
                    className="boox-search-clear"
                    onClick={(event) => {
                      event.stopPropagation()
                      updateSearch('')
                      inputRef.current?.focus()
                    }}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {expanded && suggestions.length > 0 && (
              <div className="boox-search-results" role="listbox" aria-label={language === 'ar' ? 'نتائج البحث' : 'Search results'}>
                {suggestions.map((product) => {
                  const price = visiblePrice(product)
                  const isUnavailable = !product.in_stock
                  return (
                    <Link
                      key={product.id}
                      href={getStoreProductHref(product)}
                      className="boox-search-result"
                      role="option"
                      aria-selected="false"
                      onClick={() => {
                        updateSearch('')
                        setExpanded(false)
                      }}
                    >
                      {product.images?.[0] ? (
                        <Image
                          src={product.images[0]}
                          alt=""
                          width={48}
                          height={48}
                          className={isUnavailable ? 'boox-result-image is-unavailable' : 'boox-result-image'}
                        />
                      ) : <span className="boox-result-image-placeholder" aria-hidden="true" />}
                      <span className="boox-result-name">{product.name}</span>
                      {price !== null ? (
                        <span className="boox-result-price">{price.toLocaleString(language === 'ar' ? 'ar-EG' : 'en-US')} {language === 'ar' ? 'ج.م' : 'EGP'}</span>
                      ) : product.condition !== 'new' || product.price_on_inquiry ? (
                        <span className="boox-result-quote">{language === 'ar' ? 'اطلب عرض سعر' : 'Request a quote'}</span>
                      ) : null}
                    </Link>
                  )
                })}
              </div>
            )}
          </div>

          <nav className="boox-header-actions" aria-label={language === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
            <Link href="/products" className="boox-header-link">{language === 'ar' ? 'المنتجات' : 'Products'}</Link>
            <Link href="/services" className="boox-header-link">{language === 'ar' ? 'الخدمات' : 'Services'}</Link>
            <Link href="/installments" className="boox-header-link boox-finance-nav-link">{language === 'ar' ? 'التقسيط' : 'Installments'}</Link>
            <Link href="/account" className="boox-header-link inline-flex items-center gap-1.5"><UserRound size={16} aria-hidden="true" />{language === 'ar' ? 'حسابي' : 'Account'}</Link>
            <button type="button" className="boox-language-mark" onClick={toggleLanguage} aria-label={language === 'ar' ? 'Switch language to English' : 'تغيير اللغة إلى العربية'}>{language === 'ar' ? 'ع' : 'E'}</button>
            <button
              type="button"
              className="boox-header-icon"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'فعّل المظهر الفاتح' : 'فعّل المظهر الداكن'}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
            <CartButton onClick={() => setCartOpen(true)} />
          </nav>
        </div>
      </header>
      {cartOpen && <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />}
    </>
  )
}
