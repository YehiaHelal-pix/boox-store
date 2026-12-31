import type { Product } from '@/types/database'

import { modelPreviewImages } from './model-preview-images'

export function getLocalProductImage(product: Pick<Product, 'name' | 'model' | 'color' | 'condition'>): string | null {
  if (product.condition !== 'new') return null
  const normalize = (value: string) => value.toLowerCase().replace(/[\s_-]/g, '')
  const label = normalize(product.name + ' ' + (product.model || ''))
  const color = normalize(product.color || '')
  if (!color) return null
  // Prefer the longest matching model so Pro and Pro Max never share a photo.
  const candidates = [...modelPreviewImages].sort((a, b) => b.model.length - a.model.length)
  const model = candidates.find(item => label.includes(normalize(item.name)))
  if (!model) return null
  const match = candidates.find(item => item.model === model.model &&
    [item.color, item.en, item.ar].some(value => normalize(value) === color))
  return match?.image ?? null
}

/** Additional views for this exact finish. Keep other models and used devices on their own photos. */
export function getLocalProductGallery(product: Pick<Product, 'name' | 'model' | 'color' | 'condition'>): string[] {
  const primary = getLocalProductImage(product)
  if (primary !== '/images/iphone-cutouts/iphone-17-pro-max-cosmic-orange-pair.webp') return []
  return [
    primary,
    '/images/iphone-official/iphone-17-pro-max-cosmic-orange-camera.jpg',
    '/images/iphone-official/iphone-17-pro-max-cosmic-orange-design.jpg',
    '/images/iphone-official/iphone-17-pro-max-cosmic-orange-side.jpg',
  ]
}
