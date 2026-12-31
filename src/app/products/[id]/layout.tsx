import type { Metadata } from 'next'
import { findProductByIdOrSlug } from '@/lib/supabase/queries'
import { getConditionLabel, normalizeCondition, toBoolean, toNumber } from '@/lib/products'
import { safeJsonLd } from '@/lib/seo/jsonld'
import { isStorePreview, previewProducts } from '@/lib/store-preview'
import type { ProductRow } from '@/types/database'

// Product pages are rendered per request: the metadata and the structured
// data below read the product from Neon at request time, so the build never
// touches the database (repo AGENTS.md build rule). The page itself stays
// a client component; this server layout is what carries its SEO.
export const dynamic = 'force-dynamic'

const BASE_URL = 'https://booxstore.dev'

// The price is shown only for a NEW device when the owner entered a real
// price and did not hide it or mark it "on inquiry". Used devices
// (كسر زيرو) are always quote-request — their price is never shown.
function visiblePrice(product: ProductRow): number | null {
  if (normalizeCondition(product.condition) !== 'new') return null
  if (toBoolean(product.price_hidden, false)) return null
  if (toBoolean(product.price_on_inquiry, false)) return null
  return toNumber(product.price)
}

function formatPriceEgp(price: number): string {
  return `${new Intl.NumberFormat('en-US').format(price)} ج.م`
}

function productTitle(product: ProductRow): string {
  const condition = normalizeCondition(product.condition)
  return condition ? `${product.name} ${getConditionLabel(condition)} | بوكس ستور` : `${product.name} | بوكس ستور`
}

function productDescription(product: ProductRow): string {
  const conditionValue = normalizeCondition(product.condition)
  const condition = conditionValue ? ` — ${getConditionLabel(conditionValue)}` : ''
  const price = visiblePrice(product)
  if (price !== null) {
    return `${product.name}${condition} بسعر ${formatPriceEgp(price)} في بوكس ستور.`
  }
  return `${product.name}${condition}. اطلب عرض سعر من بوكس ستور.`
}

async function loadProduct(id: string): Promise<ProductRow | null> {
  try {
    return await findProductByIdOrSlug(id)
  } catch {
    // Database unreachable at request time: no metadata and no JSON-LD,
    // the page itself still renders and reports its own loading state.
    return null
  }
}

// Mirror of the products API gate (src/app/api/products/[id]/route.ts):
// a non-admin request sees a product only when it is visible AND
// available. This layout publishes indexable metadata and JSON-LD, so it
// must apply the same gate — `?? true` matches the API exactly (a null
// flag counts as visible/available, same as the API). If the owner ever
// wants unavailable-but-visible products indexed, the API gate and this
// helper must change together.
function isPublishable(product: ProductRow): boolean {
  return (product.is_visible ?? true) && (product.is_available ?? true)
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  if (isStorePreview()) {
    const product = previewProducts.find(item => item.id === id || item.slug === id)
    if (!product) {
      return { title: 'Device not found | Boox Store', robots: { index: false, follow: true } }
    }
    return {
      title: `${product.name} | Boox Store`,
      description: `${product.name} — local visual preview.`,
      alternates: { canonical: `/products/${product.slug}` },
      robots: { index: false, follow: true },
    }
  }
  const product = await loadProduct(id)

  // Missing, hidden, or unavailable products get the noindex branch:
  // no indexable title/description/canonical, and no JSON-LD below.
  if (!product || !isPublishable(product)) {
    return {
      title: 'المنتج غير موجود | بوكس ستور',
      description: 'هذا المنتج غير موجود في بوكس ستور.',
      robots: { index: false, follow: true },
      alternates: { canonical: `/products/${id}` },
    }
  }

  // Both /products/<uuid> and /products/<slug> canonicalize to the slug URL.
  const canonical = `/products/${product.slug}`
  const title = productTitle(product)
  const description = productDescription(product)
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: { ar: canonical, en: canonical },
    },
    openGraph: {
      title,
      description,
      url: `${BASE_URL}${canonical}`,
      type: 'website',
    },
  }
}

// Product structured data (SEO-PLAN §3). The price appears only when
// visiblePrice() allows it; used devices get an offer without a price.
// Never an invented price, rating, or promise.
async function ProductJsonLd({ id }: { id: string }) {
  if (isStorePreview()) return null
  const product = await loadProduct(id)
  if (!product || !isPublishable(product)) return null

  const canonical = `${BASE_URL}/products/${product.slug}`
  const price = visiblePrice(product)
  const images = Array.isArray(product.images)
    ? product.images.filter((src): src is string => typeof src === 'string' && src.trim() !== '')
    : []

  const offer: Record<string, unknown> = {
    '@type': 'Offer',
    url: canonical,
  }
  if (product.is_available === true) offer.availability = 'https://schema.org/InStock'
  else if (product.is_available === false) offer.availability = 'https://schema.org/OutOfStock'
  if (price !== null) {
    offer.price = price
    offer.priceCurrency = 'EGP'
  }

  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url: canonical,
    offers: offer,
  }
  const description = product.short_description?.trim() || product.description?.trim()
  if (description) data.description = description
  if (images.length > 0) data.image = images
  if (product.brand?.trim()) {
    data.brand = { '@type': 'Brand', name: product.brand.trim() }
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd(data) }}
    />
  )
}

export default async function ProductLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return (
    <>
      <ProductJsonLd id={id} />
      {children}
    </>
  )
}
