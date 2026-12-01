import type { Metadata } from 'next'
import ProductsCatalog from '@/components/products/ProductsCatalog'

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

export default function ProductsPage() {
  return <ProductsCatalog />
}
