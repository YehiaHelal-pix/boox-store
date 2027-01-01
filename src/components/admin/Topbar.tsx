'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Bell, Search, Menu, ChevronDown, ExternalLink, Command, Package, MessageSquareText, Shapes, TicketPercent, PanelsTopLeft, WalletCards } from 'lucide-react'

const destinations = [
  { href: '/admin', label: 'نظرة عامة', icon: Command, keywords: 'dashboard home' },
  { href: '/admin/products', label: 'المنتجات', icon: Package, keywords: 'products stock inventory' },
  { href: '/admin/categories', label: 'التصنيفات', icon: Shapes, keywords: 'categories' },
  { href: '/admin/homepage', label: 'محتوى الواجهة', icon: PanelsTopLeft, keywords: 'homepage banners' },
  { href: '/admin/leads', label: 'الطلبات والاستفسارات', icon: MessageSquareText, keywords: 'orders leads customers' },
  { href: '/admin/accounts', label: 'الحسابات والفواتير', icon: WalletCards, keywords: 'accounts invoices' },
  { href: '/admin/coupons', label: 'الكوبونات والعروض', icon: TicketPercent, keywords: 'coupons discounts' },
]
const pageNames: Record<string, string> = {
  '/admin': 'نظرة عامة', '/admin/products': 'المنتجات', '/admin/categories': 'التصنيفات',
  '/admin/filters': 'الفلاتر والمواصفات', '/admin/homepage': 'محتوى الواجهة',
  '/admin/leads': 'الطلبات والاستفسارات', '/admin/accounts': 'الحسابات والفواتير',
  '/admin/coupons': 'الكوبونات والعروض',
}

export default function Topbar({ onMenuClick }: { onMenuClick?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const title = useMemo(() => pageNames[pathname] || (pathname.startsWith('/admin/products/') ? 'تحرير المنتج' : 'إدارة المتجر'), [pathname])
  const results = destinations.filter(item => (item.label + ' ' + item.keywords).toLowerCase().includes(query.trim().toLowerCase())).slice(0, 5)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/admin/session', { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then((data: { email?: string | null } | null) => setUserEmail(data?.email ?? null))
      .catch(() => {})
    return () => controller.abort()
  }, [])

  useEffect(() => { setQuery(''); setFocused(false) }, [pathname])

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setFocused(true)
        searchInputRef.current?.focus()
      }
      if (event.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setQuery('')
        setFocused(false)
        searchInputRef.current?.blur()
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  function navigateFirst(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && results[0]) { event.preventDefault(); router.push(results[0].href); setQuery(''); setFocused(false) }
    if (event.key === 'Escape') { setQuery(''); setFocused(false) }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.065] bg-[#090d15]/80 px-4 backdrop-blur-2xl sm:px-6 lg:px-9">
      <div className="mx-auto flex h-[4.6rem] max-w-[1600px] items-center gap-3">
        <button type="button" onClick={onMenuClick} aria-label="فتح القائمة" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.025] text-slate-300 transition hover:border-cyan-300/20 hover:text-cyan-200 lg:hidden"><Menu size={19} /></button>
        <div className="min-w-0 flex-1">
          <p className="hidden text-[10px] font-bold tracking-[.15em] text-slate-600 sm:block">BOOX STORE / ADMINISTRATION</p>
          <h1 className="truncate text-sm font-extrabold text-white sm:mt-1 sm:text-base">{title}</h1>
        </div>
        <div className="relative hidden w-full max-w-[390px] md:block">
          <Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input ref={searchInputRef} role="combobox" aria-autocomplete="list" aria-expanded={focused && Boolean(query.trim())} value={query} onChange={event => { setQuery(event.target.value); setFocused(true) }} onFocus={() => setFocused(true)} onBlur={() => window.setTimeout(() => setFocused(false), 140)} onKeyDown={navigateFirst} placeholder="ابحث عن قسم أو إجراء..." aria-label="البحث في لوحة الإدارة" className="h-10 w-full rounded-xl border border-white/[0.08] bg-white/[0.025] pr-10 pl-14 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/30 focus:bg-white/[0.04]" />
          <kbd className="pointer-events-none absolute left-3 top-1/2 rounded-md border border-white/10 px-1.5 py-0.5 text-[9px] text-slate-600">Enter</kbd>
          {focused && query.trim() && <div className="absolute inset-x-0 top-[calc(100%+9px)] overflow-hidden rounded-2xl border border-white/10 bg-[#101722] p-1.5 shadow-2xl">{results.length ? results.map(item => { const Icon = item.icon; return <button type="button" key={item.href} onMouseDown={event => event.preventDefault()} onClick={() => router.push(item.href)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right text-xs font-semibold text-slate-300 hover:bg-white/[0.055] hover:text-white"><Icon size={15} className="text-cyan-300" />{item.label}</button> }) : <p className="px-3 py-3 text-xs text-slate-500">لا توجد نتائج مطابقة.</p>}</div>}
        </div>
        <Link href="/admin/leads" aria-label="الطلبات والاستفسارات" title="الطلبات والاستفسارات" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.025] text-slate-400 transition hover:border-cyan-300/20 hover:text-cyan-200"><Bell size={17} /></Link>
        <span className="hidden h-7 w-px bg-white/10 sm:block" />
        <div className="hidden min-w-0 items-center gap-2.5 sm:flex">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-cyan-300/15 bg-gradient-to-br from-cyan-300/15 to-blue-500/10 text-xs font-black text-cyan-200">{userEmail?.slice(0, 1).toUpperCase() || 'A'}</div>
          <div className="min-w-0 max-w-[190px]"><p className="text-[10px] font-bold text-slate-500">مسؤول المتجر</p><p className="mt-0.5 truncate text-[11px] font-semibold text-slate-300" dir="ltr">{userEmail || 'جاري التحقق...'}</p></div>
          <ChevronDown size={13} className="text-slate-600" />
        </div>
        <Link href="/" target="_blank" rel="noreferrer" aria-label="فتح المتجر" title="فتح المتجر" className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] text-slate-500 transition hover:border-white/15 hover:text-white sm:grid"><ExternalLink size={16} /></Link>
      </div>
    </header>
  )
}
