import { getCategoryMap, getSimilarProducts } from '@/lib/supabase/queries'
import { normalizeProductRow } from '@/lib/products'
import ProductCard from './ProductCard'
import { ShoppingBag } from 'lucide-react'

export default async function SimilarProducts({ category, excludeId }: { category: string; excludeId: string }) {
  const [products, categoryMap] = await Promise.all([
    getSimilarProducts(category, excludeId),
    getCategoryMap(true),
  ])

  if (!products || products.length === 0) return null

  return (
    <section className="mt-20">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-2 bg-white/5 rounded-lg border border-white/10">
          <ShoppingBag size={20} className="text-[var(--neon-cyan)]" />
        </div>
        <h2 className="text-2xl font-bold text-white">منتجات مشابهة</h2>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={normalizeProductRow(product, categoryMap)} />
        ))}
      </div>
    </section>
  )
}
