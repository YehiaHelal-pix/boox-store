'use client'
import { useEffect, useState } from 'react'
import type { Product } from '@/types/database'
import { useCustomer } from '@/hooks/useCustomer'
import ProductCard from './ProductCard'
import { Clock } from 'lucide-react'

export default function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const { customer, isLoaded } = useCustomer()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchRecent() {
      if (!isLoaded) return
      const ids = (customer.viewed_products || []).filter((id) => id !== excludeId)

      if (ids.length === 0) {
        setProducts([])
        setLoading(false)
        return
      }

      setLoading(true)
      // /api/products?ids= returns the normalized products; the ids filter
      // bypasses the availability filter, like the old in('id', ...) query.
      const response = await fetch(`/api/products?ids=${ids.slice(0, 6).join(',')}`)
      const data = (await response.json()) as Product[]
      const byId = new Map((Array.isArray(data) ? data : []).map((product) => [product.id, product]))

      // Keep the order the customer viewed them in.
      const ordered = ids
        .slice(0, 6)
        .map((id) => byId.get(id))
        .filter((product): product is Product => Boolean(product))

      setProducts(ordered)
      setLoading(false)
    }

    void fetchRecent()
  }, [customer.viewed_products, excludeId, isLoaded])

  if (!isLoaded || (products.length === 0 && !loading)) return null

  return (
    <section className="mt-20">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-2 bg-white/5 rounded-lg border border-white/10">
          <Clock size={20} className="text-[var(--neon-cyan)]" />
        </div>
        <h2 className="text-2xl font-bold text-white">شاهدته قريب</h2>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, index) => (
            <div key={index} className="aspect-[3/4] glass rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  )
}
