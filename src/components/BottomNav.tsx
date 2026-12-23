'use client'

import Link from 'next/link'
import { Headphones, House, Smartphone, Wrench } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

const items = [
  { href: '/', key: 'home', icon: House },
  { href: '/products', key: 'products', icon: Smartphone },
  { href: '/maintenance', key: 'maintenance', icon: Wrench },
  { href: '/support', key: 'support', icon: Headphones },
] as const

export default function BottomNav() {
  const pathname = usePathname()
  const en = useSiteLanguage() === 'en'
  const labels = en
    ? { home: 'Home', products: 'Devices', maintenance: 'Repair', support: 'Support' }
    : { home: 'الرئيسية', products: 'الأجهزة', maintenance: 'الصيانة', support: 'الدعم' }

  return (
    <nav className="boox-mobile-nav" aria-label={en ? 'Store navigation' : 'التنقل في المتجر'}>
      {items.map(({ href, key, icon: Icon }) => {
        const active = key === 'home' ? pathname === '/' : pathname.startsWith(href)
        return (
          <Link key={key} href={href} className={active ? 'is-active' : ''} aria-current={active ? 'page' : undefined}>
            <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
            <span>{labels[key]}</span>
          </Link>
        )
      })}
    </nav>
  )
}
