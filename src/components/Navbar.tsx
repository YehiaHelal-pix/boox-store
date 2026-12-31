'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { Moon, Search, Sun, X, Tag } from 'lucide-react'
import CartButton from '@/components/cart/CartButton'
import type { Product } from '@/types/database'
import { getStoreProductHref, matchesSearch, shownPrice } from '@/lib/products'
import { useProducts } from '@/hooks/useProducts'

const CartDrawer = dynamic(() => import('@/components/cart/CartDrawer'), { ssr: false })

export default function Navbar() {
  const [expanded, setExpanded] = useState(false)
  const [searchValue, setSearchValue] = useState('')
  // Same catalog source + refresh as the shop grids (60s visible-tab
  // refresh + instant on tab return), so suggestions never keep a
  // stale price or a model the owner has since hidden all session.
  const { products } = useProducts()
  const [cartOpen, setCartOpen] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [language, setLanguage] = useState<'ar' | 'en'>('ar')
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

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


  // Same matching as the catalog search: «ايفون 13» and glued
  // "iphone13" both find iPhone 13, "ايفون 1" does not match 1x.
  const suggestions = searchValue.trim()
    ? products.filter((product) => matchesSearch(product, searchValue)).slice(0, 5)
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
    window.setTimeout(() => inputRef.current?.focus(), 80)
  }

  useEffect(() => {
    function handleOutsideClick(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setExpanded(false)
    }
    document.addEventListener('pointerdown', handleOutsideClick)
    return () => document.removeEventListener('pointerdown', handleOutsideClick)
  }, [searchValue])

  return (
    <>
      <header className="boox-header">
        <div className="boox-header-inner">
          <Link href="/" className="boox-brand" aria-label="بوكس ستور، الرئيسية">
            <Image
              src="/assets/boox-store-logo-original-cropped.png"
              alt="بوكس ستور"
              width={56}
              height={56}
              priority
              className="boox-brand-logo"
            />
            <span>بوكس ستور</span>
          </Link>

          <nav className="boox-header-actions" aria-label={language === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}>
            <Link href="/products" className="boox-header-link"><Image src="/assets/navigation/shopping.png" alt="" width={24} height={24} className="boox-nav-art" />{language === 'ar' ? 'الأجهزة' : 'Devices'}</Link>
            <Link href="/products?offers=1" className="boox-header-link"><Tag size={20} aria-hidden="true" />{language === 'ar' ? 'العروض' : 'Offers'}</Link>
            <Link href="/maintenance" className="boox-header-link"><Image src="/assets/navigation/repair.png" alt="" width={24} height={24} className="boox-nav-art" />{language === 'ar' ? 'الصيانة' : 'Repair'}</Link>
            <Link href="/services" className="boox-header-link"><Image src="/assets/navigation/orders.png" alt="" width={24} height={24} className="boox-nav-art" />{language === 'ar' ? 'الاستبدال' : 'Trade-in'}</Link>
            <Link href="/support" className="boox-header-link"><Image src="/assets/navigation/support.png" alt="" width={24} height={24} className="boox-nav-art" />{language === 'ar' ? 'الدعم' : 'Support'}</Link>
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
        {/* Dynamic-Island search: a small capsule centred at the top
            of the sticky header; tapping expands it into the full
            search field, closing/blur shrinks it back. Still in DOM
            order inside the header before <main> (no portal). */}
        <div className="boox-search-row">
          <div className="boox-search" ref={wrapperRef} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setExpanded(false) }}>
            <div className={`boox-search-pill boox-island${expanded ? ' is-expanded' : ''}`}>
              <Search size={18} aria-hidden="true" className="island-search-icon" />
              {!expanded ? (
                <button type="button" className="boox-search-open" onClick={openSearch} aria-expanded={expanded}>{language === 'ar' ? 'ابحث' : 'Search'}</button>
              ) : (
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
              )}
              {expanded && (
                <button
                  type="button"
                  aria-label={searchValue ? (language === 'ar' ? 'امسح البحث' : 'Clear search') : (language === 'ar' ? 'اقفل البحث' : 'Close search')}
                  className="boox-search-clear"
                  onClick={(event) => {
                    event.stopPropagation()
                    if (searchValue) { updateSearch(''); inputRef.current?.focus() } else setExpanded(false)
                  }}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            {expanded && suggestions.length > 0 && (
              <div className="boox-search-results" role="listbox" aria-label={language === 'ar' ? 'نتائج البحث' : 'Search results'}>
                {suggestions.map((product) => {
                  const price = shownPrice(product)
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
        </div>
      </header>
      {cartOpen && <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />}
    </>
  )
}
