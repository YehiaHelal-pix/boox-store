'use client'

import Image from 'next/image'
import type { CSSProperties, ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import { OWNER_LINKS, siteLink } from '@/lib/site-links'

interface ContactConfig {
  whatsapp_number?: string
  maps_url?: string
  instagram_url?: string
  facebook_url?: string
  tiktok_url?: string
}

// Owner-provided real contact links (2026-12-31). Admin settings may
// override them; nothing here is invented and no other account is
// added. External links open with rel="noopener noreferrer".
const DEFAULT_CONFIG: ContactConfig = {
  whatsapp_number: OWNER_LINKS.whatsappNumber,
  maps_url: OWNER_LINKS.maps,
  instagram_url: OWNER_LINKS.instagram,
  facebook_url: OWNER_LINKS.facebook,
  tiktok_url: OWNER_LINKS.tiktok,
}

function SocialImage({ name }: { name: string }) {
  if (name === 'whatsapp') return <>
    <Image src="/assets/social/whatsapp.webp" unoptimized alt="" width={64} height={64} className="boox-social-image boox-whatsapp-dark" />
    <Image src="/assets/social/whatsapp-light.webp" unoptimized alt="" width={64} height={64} className="boox-social-image boox-whatsapp-light" />
  </>
  if (name === 'facebook') return <>
    <Image src="/assets/social/facebook-dark.webp" unoptimized alt="" width={64} height={64} className="boox-social-image boox-facebook-dark" />
    <Image src="/assets/social/facebook.webp" unoptimized alt="" width={64} height={64} className="boox-social-image boox-facebook-light" />
  </>
  if (name === 'instagram') return <>
    <Image src="/assets/social/instagram-dark.webp" unoptimized alt="" width={64} height={64} className="boox-social-image boox-instagram-dark" />
    <Image src="/assets/social/instagram-light.webp" unoptimized alt="" width={64} height={64} className="boox-social-image boox-instagram-light" />
  </>
  return <Image src={'/assets/social/' + name + '.webp'} unoptimized alt="" width={64} height={64} className="boox-social-image" />
}

function SocialCard({
  href,
  label,
  handle,
  className,
  children,
}: {
  href?: string
  label: string
  handle: string
  className: string
  children: ReactNode
}) {
  // No link configured = the card simply does not exist. The store
  // never shows an "unavailable / coming soon" placeholder.
  if (!href) return null
  return (
    <a href={href} className={`social-media-card ${className}`} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
      <span className="social-media-icon">{children}</span>
      <span className="social-media-meta">
        <strong>{label}</strong>
        <small>{handle}</small>
      </span>
    </a>
  )
}

export default function Contact() {
  const en = useSiteLanguage() === 'en'
  const [siteConfig, setSiteConfig] = useState<ContactConfig>(DEFAULT_CONFIG)

  useEffect(() => {
    fetch('/api/settings')
      .then((response) => response.json())
      .then((data: Partial<ContactConfig> & { error?: string }) => {
        if (!data.error) {
          setSiteConfig((current) => ({
            ...current,
            ...data,
            // Scheme+host validated; a bad stored value keeps the
            // owner's real link instead of rendering.
            maps_url: siteLink('maps_url', data.maps_url),
            instagram_url: siteLink('instagram_url', data.instagram_url),
            facebook_url: siteLink('facebook_url', data.facebook_url),
            tiktok_url: siteLink('tiktok_url', data.tiktok_url),
          }))
        }
      })
      .catch(() => undefined)
  }, [])

  return (
    <section id="contact">
      <h2 className="section-title-lg anim-reveal" style={{ animation: 'fadeInDown 0.6s ease both' }}>
        <span className="neon-underline">{en ? 'Contact us' : 'تواصل معنا'}</span>
      </h2>

      <div className="contact-cards anim-reveal">
        <a href={OWNER_LINKS.whatsapp} target="_blank" rel="noopener noreferrer" className="contact-link-card" style={{ '--hover-color': '#25d366', animation: 'fadeInUp 0.5s ease 0.1s both' } as CSSProperties}>
          <div className="contact-icon-wrap"><SocialImage name="whatsapp" /></div>
          <div className="contact-info">
            <strong>WhatsApp</strong>
            <span dir="ltr">01113614021</span>
            <span>{en ? 'Quick replies to questions and requests' : 'رد سريع على الاستفسارات والطلبات'}</span>
          </div>
        </a>

        <a href={siteLink('maps_url', siteConfig.maps_url)} target="_blank" rel="noopener noreferrer" className="contact-link-card" style={{ '--hover-color': '#4285f4', animation: 'fadeInUp 0.5s ease 0.2s both' } as CSSProperties}>
          <div className="contact-icon-wrap"><SocialImage name="maps" /></div>
          <div className="contact-info">
            <strong>{en ? 'Address / directions' : 'العنوان / الاتجاهات'}</strong>
            <span>{en ? OWNER_LINKS.addressEn : OWNER_LINKS.addressAr}</span>
          </div>
        </a>
      </div>

      {<div className="social-wall">
        <p className="social-wall-title" style={{ animation: 'fadeInDown 0.5s ease both' }}>{en ? 'Follow us' : 'تابعنا على منصات التواصل'}</p>
        <div className="social-media-grid">
          <SocialCard href={siteConfig.facebook_url} label="Facebook" handle="Boox Store" className="social-card-facebook">
            <SocialImage name="facebook" />
          </SocialCard>

          <SocialCard href={siteConfig.instagram_url} label="Instagram" handle="ahmed_boox22" className="social-card-instagram">
            <SocialImage name="instagram" />
          </SocialCard>

          <SocialCard href={siteConfig.tiktok_url} label="TikTok" handle="@boox_store" className="social-card-tiktok">
            <SocialImage name="tiktok" />
          </SocialCard>
        </div>
      </div>}

      <div className="site-footer-brand anim-reveal">
        <div className="site-footer-brandmark">
          <span className="site-footer-brand-wordmark">Boox Store</span>
          <span className="site-footer-brand-logo">
            <Image src="/assets/boox-mark.svg" alt="Boox Store Logo" width={64} height={64} />
          </span>
        </div>
        <p className="site-footer-brand-copy">{en ? 'Your destination for Apple devices and services in Egypt, with responsive service and clear options.' : 'وجهتك لأجهزة وخدمات أبل في مصر، بخدمة سريعة وخيارات واضحة.'}</p>
      </div>

      <div className="site-footer-inline anim-reveal">
        <div className="site-footer-copy">©2026 Boox Store {en ? 'All rights reserved.' : 'جميع الحقوق محفوظة.'}</div>
        <div className="site-footer-designer">
          <span className="site-footer-designer-label" style={{ color: '#e0e2eeff', textShadow: '0 0 8px rgba(99,102,241,0.6), 0 0 20px rgba(99,102,241,0.3)', letterSpacing: '0.05em', fontWeight: 600 }}>Designed by</span>
          <span className="site-footer-designer-name">yehia helal</span>
        </div>
      </div>
    </section>
  )
}
