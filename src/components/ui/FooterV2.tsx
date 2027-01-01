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

// The same iOS-style artwork used by the home Contact section. The
// footer is on every page, so the social icons live here too — real
// owner links only, never an "unavailable" placeholder.
function FooterSocialIcon({ name }: { name: string }) {
  if (name === 'whatsapp') return <>
    <Image src="/assets/social/whatsapp.webp" unoptimized alt="" width={52} height={52} className="boox-footer-social-image boox-footer-whatsapp-dark" />
    <Image src="/assets/social/whatsapp-light.webp" unoptimized alt="" width={52} height={52} className="boox-footer-social-image boox-footer-whatsapp-light" />
  </>
  if (name === 'facebook') return <>
    <Image src="/assets/social/facebook-dark.webp" unoptimized alt="" width={52} height={52} className="boox-footer-social-image boox-footer-facebook-dark" />
    <Image src="/assets/social/facebook.webp" unoptimized alt="" width={52} height={52} className="boox-footer-social-image boox-footer-facebook-light" />
  </>
  if (name === 'instagram') return <>
    <Image src="/assets/social/instagram-dark.webp" unoptimized alt="" width={52} height={52} className="boox-footer-social-image boox-footer-instagram-dark" />
    <Image src="/assets/social/instagram-light.webp" unoptimized alt="" width={52} height={52} className="boox-footer-social-image boox-footer-instagram-light" />
  </>
  return <Image src={'/assets/social/' + name + '.webp'} unoptimized alt="" width={52} height={52} className="boox-footer-social-image" />
}

export default function FooterV2() {
  const en = useSiteLanguage() === 'en'
  const socials = [
    {
      name: 'whatsapp',
      href: OWNER_LINKS.whatsapp,
      label: en ? 'WhatsApp' : 'واتساب',
      aria: en ? 'Boox Store on WhatsApp 01113614021' : 'بوكس ستور على واتساب 01113614021',
    },
    {
      name: 'instagram',
      href: OWNER_LINKS.instagram,
      label: en ? 'Instagram' : 'إنستاجرام',
      aria: en ? 'Boox Store on Instagram' : 'بوكس ستور على إنستاجرام',
    },
    {
      name: 'facebook',
      href: OWNER_LINKS.facebook,
      label: en ? 'Facebook' : 'فيسبوك',
      aria: en ? 'Boox Store on Facebook' : 'بوكس ستور على فيسبوك',
    },
    {
      name: 'tiktok',
      href: OWNER_LINKS.tiktok,
      label: en ? 'TikTok' : 'تيك توك',
      aria: en ? 'Boox Store on TikTok' : 'بوكس ستور على تيك توك',
    },
    {
      name: 'maps',
      href: OWNER_LINKS.maps,
      label: en ? 'Address' : 'العنوان',
      aria: en ? `Store address and directions: ${OWNER_LINKS.addressEn}` : `عنوان المحل والاتجاهات: ${OWNER_LINKS.addressAr}`,
    },
  ]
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
        <nav className="boox-footer-socials" aria-label={en ? 'Boox Store on social media' : 'بوكس ستور على منصات التواصل'}>
          {socials.map((social) => (
            <a
              key={social.name}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`boox-footer-social boox-footer-social-${social.name}`}
              aria-label={social.aria}
              title={social.aria}
            >
              <FooterSocialIcon name={social.name} />
              <span>{social.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </footer>
  )
}
