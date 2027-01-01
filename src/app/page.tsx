import type { Metadata } from 'next'
import Hero from '@/components/Hero'
import ProductsGrid from '@/components/ProductsGrid'
import FeaturedProducts from '@/components/home/FeaturedProducts'
import Services from '@/components/Services'
import Contact from '@/components/Contact'
import { getSiteConfig } from '@/lib/support/queries'
import { sameAsLinks } from '@/lib/site-links'
import { heroModelVisible, serverInitialCatalog } from '@/lib/server-catalog'
import { safeJsonLd } from '@/lib/seo/jsonld'
import { query } from '@/lib/db'
import { normalizeProductRow } from '@/lib/products'
import type { Product, ProductRow } from '@/types/database'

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
  // sameAs = the owner's real profiles. A validated admin setting
  // (https + exact host) may override; anything else falls back to
  // the real link, so sameAs is never empty or a look-alike host.
  let sameAs: string[]
  try {
    sameAs = sameAsLinks(await getSiteConfig())
  } catch {
    sameAs = sameAsLinks()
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
      streetAddress: 'عند موقف معرض المراتب، كورنيش النيل، الجلاتمة، منشأة القناطر',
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
    sameAs,
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd(data) }}
    />
  )
}

async function featuredProducts(): Promise<Product[]> {
  try {
    const rows = await query<ProductRow>(
      `SELECT * FROM public.products
        WHERE is_featured = true AND is_visible = true AND is_available = true
        ORDER BY created_at DESC LIMIT 12`,
    )
    return rows.map((row) => normalizeProductRow(row))
  } catch {
    // DB unreachable: no featured section (never invented products).
    return []
  }
}

export default async function Home() {
  const [featured, initialCatalog, showcaseVisible] = await Promise.all([
    featuredProducts(),
    serverInitialCatalog(),
    heroModelVisible(),
  ])
  return (
    <>
      <LocalBusinessJsonLd />
      <Hero showcaseVisible={showcaseVisible} />
      <FeaturedProducts initialProducts={featured} />
      <ProductsGrid serverInitial={initialCatalog} />
      <Services />
      <Contact />
    </>
  )
}
