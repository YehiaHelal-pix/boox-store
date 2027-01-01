'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

const links = [
  { href: '/products', label: 'المنتجات' },
  { href: '/services', label: 'الخدمات' },
  { href: '/installments', label: 'التقسيط' },
  { href: '/support', label: 'الدعم' },
]

export default function FooterV2() {
  const en = useSiteLanguage() === 'en'
  return (
    <footer className="boox-footer">
      <div className="boox-footer-inner">
        <Link href="/" className="boox-footer-brand" aria-label={en ? 'Boox Store, home' : 'بوكس ستور، الرئيسية'}>
          <Image src="/assets/boox-store-logo-neon.png" alt="" width={44} height={44} />
          <span>Boox Store</span>
        </Link>
        <nav className="boox-footer-links" aria-label={en ? 'Store links' : 'روابط المتجر'}>
          {links.map((link) => <Link key={link.href} href={link.href}>{en ? ({ '/products': 'Products', '/services': 'Services', '/installments': 'Installments', '/support': 'Support' }[link.href]) : link.label}</Link>)}
        </nav>
      </div>
    </footer>
  )
}
