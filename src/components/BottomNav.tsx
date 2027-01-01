'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

const items = [
  { href: '/', key: 'home', artwork: 'home' },
  { href: '/products', key: 'products', artwork: 'shopping' },
  { href: '/maintenance', key: 'maintenance', artwork: 'repair' },
  { href: '/support', key: 'support', artwork: 'support' },
] as const

export default function BottomNav() {
  const pathname = usePathname()
  const en = useSiteLanguage() === 'en'
  const labels = en
    ? { home: 'Home', products: 'Devices', maintenance: 'Repair', support: 'Support' }
    : { home: 'الرئيسية', products: 'الأجهزة', maintenance: 'الصيانة', support: 'الدعم' }

  return (
    <nav className="boox-mobile-nav" aria-label={en ? 'Store navigation' : 'التنقل في المتجر'}>
      {items.map(({ href, key, artwork }) => {
        const active = key === 'home' ? pathname === '/' : pathname.startsWith(href)
        return (
          <Link key={key} href={href} className={active ? 'is-active' : ''} aria-current={active ? 'page' : undefined}>
            <Image src={'/assets/navigation/' + artwork + '.png'} width={32} height={32} alt="" className="boox-nav-art" />
            <span>{labels[key]}</span>
          </Link>
        )
      })}
    </nav>
  )
}
