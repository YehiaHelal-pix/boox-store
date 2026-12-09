'use client'
import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import type { Product } from '@/types/database'
import ProductCardV2 from '@/components/ui/ProductCardV2'

export default function ProductGrid({ products }: { products: Product[] }) {
  const gridRef = useRef<HTMLDivElement>(null)
  const previousLayout = useRef<Map<string, DOMRect> | null>(null)
  const previousIds = useRef<string>('')
  const activeAnimations = useRef<gsap.core.Tween[]>([])

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const stopMotion = () => {
      activeAnimations.current.forEach((animation) => animation.kill())
      activeAnimations.current = []
      gridRef.current?.querySelectorAll<HTMLElement>('[data-product-id]').forEach((node) => {
        gsap.set(node, { clearProps: 'transform,opacity' })
      })
    }
    motionPreference.addEventListener('change', stopMotion)
    return () => motionPreference.removeEventListener('change', stopMotion)
  }, [])

  useLayoutEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const nodes = Array.from(grid.querySelectorAll<HTMLElement>('[data-product-id]'))
    const ids = products.map((product) => product.id).join('|')
    const currentLayout = new Map(nodes.map((node) => [node.dataset.productId ?? '', node.getBoundingClientRect()]))
    const oldLayout = previousLayout.current
    const shouldAnimate = oldLayout !== null && ids !== previousIds.current &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (shouldAnimate) {
      activeAnimations.current.forEach((animation) => animation.kill())
      activeAnimations.current = []
      for (const node of nodes) {
        const id = node.dataset.productId ?? ''
        const previous = oldLayout.get(id)
        if (!previous) {
          activeAnimations.current.push(gsap.fromTo(node, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.24, ease: 'power1.out', overwrite: true }))
          continue
        }
        const current = currentLayout.get(id)
        if (!current) continue
        const x = previous.left - current.left
        const y = previous.top - current.top
        if (x !== 0 || y !== 0) {
          gsap.set(node, { x, y })
          activeAnimations.current.push(gsap.to(node, { x: 0, y: 0, duration: 0.32, ease: 'power1.out', overwrite: true }))
        }
      }
    }

    previousLayout.current = currentLayout
    previousIds.current = ids
  }, [products])

  if (products.length === 0) {
    return (
      <div className="ppc-empty-state">
        <div className="ppc-empty-icon">
          <svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="1.2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </div>
        <h3 className="ppc-empty-title">لا توجد منتجات</h3>
        <p className="ppc-empty-text">جرّب تغيير الفلاتر أو البحث باسم مختلف</p>
      </div>
    )
  }

  return (
    <div ref={gridRef} className="premium-products-grid">
      {products.map((product) => (
        <div key={product.id} data-product-id={product.id}>
          <ProductCardV2 product={product} />
        </div>
      ))}
    </div>
  )
}
