'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import { OWNER_LINKS } from '@/lib/site-links'

const links = [
  { href: '/products', label: 'الأجهزة' },
  { href: '/maintenance', label: 'الصيانة' },
  { href: '/services', label: 'الاستبدال' },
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
          {links.map((link) => <Link key={link.href} href={link.href}>{en ? ({ '/products': 'Devices', '/maintenance': 'Repair', '/services': 'Trade-in', '/support': 'Support' }[link.href]) : link.label}</Link>)}
        </nav>
        <a
          href={OWNER_LINKS.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="boox-footer-whatsapp"
          aria-label={en ? 'Boox Store on Instagram' : 'بوكس ستور على إنستاجرام'}
        >
          <span>{en ? 'Instagram' : 'إنستاجرام'}</span>
        </a>
        <a
          href={OWNER_LINKS.facebook}
          target="_blank"
          rel="noopener noreferrer"
          className="boox-footer-whatsapp"
          aria-label={en ? 'Boox Store on Facebook' : 'بوكس ستور على فيسبوك'}
        >
          <span>{en ? 'Facebook' : 'فيسبوك'}</span>
        </a>
        <a
          href={OWNER_LINKS.tiktok}
          target="_blank"
          rel="noopener noreferrer"
          className="boox-footer-whatsapp"
          aria-label={en ? 'Boox Store on TikTok' : 'بوكس ستور على تيك توك'}
        >
          <span>{en ? 'TikTok' : 'تيك توك'}</span>
        </a>
        <a
          href={OWNER_LINKS.maps}
          target="_blank"
          rel="noopener noreferrer"
          className="boox-footer-address"
          aria-label={en ? `Store address and directions: ${OWNER_LINKS.addressEn}` : `عنوان المحل والاتجاهات: ${OWNER_LINKS.addressAr}`}
        >
          <span>{en ? 'Address / directions' : 'العنوان / الاتجاهات'}</span>
        </a>
        <a
          href={OWNER_LINKS.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="boox-footer-whatsapp"
          aria-label={en ? 'Boox Store on WhatsApp 01113614021' : 'بوكس ستور على واتساب 01113614021'}
        >
          <span>{en ? 'WhatsApp' : 'واتساب'}</span>
          <span dir="ltr">01113614021</span>
        </a>
      </div>
    </footer>
  )
}
