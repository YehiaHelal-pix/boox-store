'use client'

import Link from 'next/link'
import { Check, Layers3 } from 'lucide-react'
import type { Product } from '@/types/database'
import { getStoreProductHref } from '@/lib/products'

export default function ProductVariants({ product, products, english: en, onSelect }: { product: Product; products: Product[]; english: boolean; onSelect?: (variant: Product) => void }) {
  const variants = products.filter(p => p.is_visible && p.is_available && p.category === product.category && p.model === product.model)
  if (variants.length < 2) return null
  return <section className="boox-variants">
    <h2><Layers3 size={19} aria-hidden="true" />{en ? 'Choose a configuration' : 'اختار النسخة المناسبة'}</h2>
    <div className="boox-variant-list">{variants.map(p => {
      const current = p.id === product.id
      const content = <><span className="boox-variant-color" style={{ backgroundColor: p.color_hex || '#9295a1' }} /><span><strong>{p.color}</strong><small>{p.storage_size || p.storage}{p.battery_health ? ' · ' + p.battery_health + '%' : ''}</small></span>{current && <Check size={16} aria-hidden="true" />}</>
      return current ? <span className="boox-variant" key={p.id} aria-current="true">{content}</span>
        : <Link className="boox-variant" key={p.id} href={getStoreProductHref(p)} onClick={event => {
          if (!onSelect) return
          event.preventDefault()
          onSelect(p)
        }}>{content}</Link>
    })}</div>
  </section>
}
