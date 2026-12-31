'use client'
import { useProducts } from '@/hooks/useProducts'
import ProductGrid from '../products/ProductGrid'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { Product } from '@/types/database'

/**
 * Home featured section: only real owner-featured products (the
 * static model catalog is never featured). Server-rendered initial
 * list when the home page could read the DB, so there is no flash;
 * when there are no featured products the section is honestly
 * absent instead of an empty placeholder box.
 */
export default function FeaturedProducts({ initialProducts }: { initialProducts?: Product[] }) {
  const { products } = useProducts('featured=1', initialProducts)
  const featured = products.filter((product) => product.is_featured)
  if (featured.length === 0) return null

  return (
    <section className="py-16 px-4 lg:px-[var(--container)] max-w-7xl mx-auto">
      <div className="flex justify-between items-end mb-10">
        <div>
          <h2 className="text-3xl md:text-4xl font-black text-white mb-3">المنتجات المميزة</h2>
          <div className="w-24 h-1.5 bg-gradient-to-r from-[var(--neon-cyan)] to-[var(--neon)] rounded-full" />
        </div>
        <Link href="/products" className="text-[var(--neon-cyan)] font-bold flex items-center gap-1 hover:text-white transition-colors group text-lg pb-1">
          عرض الكل <ArrowLeft size={20} className="transform group-hover:-translate-x-1.5 transition-transform" />
        </Link>
      </div>
      <ProductGrid products={featured} />
    </section>
  )
}
