import type { Metadata } from 'next'
import ProductsCatalog from '@/components/products/ProductsCatalog'
import { serverInitialCatalog } from '@/lib/server-catalog'

export const metadata: Metadata = {
  title: 'آيفون للبيع | بوكس ستور',
  description: 'تصفح آيفون جديد وكسر زيرو في بوكس ستور.',
  alternates: {
    canonical: '/products',
    languages: { ar: '/products', en: '/products' },
  },
  openGraph: {
    title: 'آيفون للبيع | بوكس ستور',
    description: 'تصفح آيفون جديد وكسر زيرو في بوكس ستور.',
    url: 'https://booxstore.dev/products',
  },
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === 'string') params.set(key, value)
  }
  const unitFiltered = ['condition', 'color', 'storage', 'battery_min', 'featured', 'offers', 'min_price', 'max_price']
    .some((key) => params.has(key))
  const serverInitial = unitFiltered ? undefined : await serverInitialCatalog()
  return <ProductsCatalog initialSearch={params.toString()} serverInitial={serverInitial} />
}
