import type { Metadata } from 'next'
import Hero from '@/components/Hero'
import ProductsGrid from '@/components/ProductsGrid'
import Services from '@/components/Services'
import Contact from '@/components/Contact'
import { getSiteConfig, getStringSetting } from '@/lib/support/queries'
import { safeJsonLd } from '@/lib/seo/jsonld'

// The homepage is rendered per request so the LocalBusiness `sameAs` links
// below are read from the admin settings at render time (never hardcoded).
// The page shell is light — its content is fetched client-side — so the
// cost is one small settings read per request. If the settings read fails
// (no database available), the page still renders and `sameAs` is simply
// omitted.
export const dynamic = 'force-dynamic'

// Title and description come from the root layout; this segment adds only
// the homepage canonical URL and hreflang (the site serves Arabic and
// English from the same URL via the in-page language switcher).
export const metadata: Metadata = {
  alternates: {
    canonical: '/',
    languages: { ar: '/', en: '/' },
  },
}

// LocalBusiness structured data (SEO-PLAN §3). Every value is a verified
// Business Profile fact; `sameAs` comes from the admin settings at render
// time and is omitted entirely when the settings are unavailable.
async function LocalBusinessJsonLd() {
  let sameAs: string[] = []
  try {
    const config = await getSiteConfig()
    sameAs = ['instagram_url', 'facebook_url', 'tiktok_url']
      .map((key) => getStringSetting(config, key))
      .filter((url): url is string => url !== null && /^https?:\/\//i.test(url))
  } catch {
    sameAs = []
  }

  const data = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: 'Boox Store',
    alternateName: 'بوكس ستور',
    url: 'https://booxstore.dev/',
    telephone: '+201113614021',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'كورنيش النيل، المناشي البلد، منشأة القناطر',
      addressLocality: 'منشأة القناطر',
      addressRegion: 'الجيزة',
      postalCode: '12964',
      addressCountry: 'EG',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 30.17455,
      longitude: 31.1247846,
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '00:00',
      closes: '23:59',
    },
    foundingDate: '2020-03-01',
    ...(sameAs.length > 0 ? { sameAs } : {}),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd(data) }}
    />
  )
}

export default async function Home() {
  return (
    <>
      <LocalBusinessJsonLd />
      <Hero />
      <ProductsGrid />
      <Services />
      <Contact />
    </>
  )
}
