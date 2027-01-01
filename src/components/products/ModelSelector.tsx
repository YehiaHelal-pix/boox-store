'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { modelPreviewImages } from '@/lib/model-preview-images'
import { IPHONE_MODELS } from '@/lib/apple-data'
import { MODEL_CATALOG } from '@/lib/model-catalog'
import StoreImage from '@/components/StoreImage'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import type { Product } from '@/types/database'

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g, '')
const arabicColors: Record<string, string> = {
  black: 'أسود', white: 'أبيض', silver: 'فضي', gold: 'ذهبي', blue: 'أزرق', pink: 'وردي',
  green: 'أخضر', yellow: 'أصفر', purple: 'موف', teal: 'تركواز', ultramarine: 'أزرق ألترا مارين',
  'desert titanium': 'تيتانيوم صحراوي', 'natural titanium': 'تيتانيوم طبيعي',
  'white titanium': 'تيتانيوم أبيض', 'black titanium': 'تيتانيوم أسود', 'blue titanium': 'تيتانيوم أزرق',
  'deep purple': 'موف غامق', 'space black': 'أسود فضائي', 'space gray': 'رمادي فضائي',
  graphite: 'جرافيت', 'sierra blue': 'أزرق سييرا', 'alpine green': 'أخضر ألباين',
  midnight: 'أزرق ليلي', starlight: 'أبيض نجمي', coral: 'مرجاني', 'product red': 'أحمر', productred: 'أحمر',
  'midnight green': 'أخضر ليلي', 'pacific blue': 'أزرق باسيفيك',
}
const arabicColor = (value: string) => {
  const key = value.toLowerCase().replace(/[()]/g, '').trim()
  return arabicColors[key] ?? arabicColors[key.replace(/\s/g, '')] ?? value
}
const modelImages: Record<string, string> = {
  iphone16promax: '/images/iphone-official/iphone-16-pro-max-hero.jpg',
  iphone16pro: '/images/iphone-official/iphone-16-pro-hero.jpg',
  iphone16plus: '/images/iphone-official/iphone-16-ultramarine.jpg',
  iphone16: '/images/iphone-official/iphone-16-ultramarine.jpg',
  iphone15promax: '/images/iphone-official/iphone-15-pro-lineup-design.jpg',
  iphone15pro: '/images/iphone-official/iphone-15-pro-lineup-design.jpg',
  iphone15plus: '/images/iphone-official/iphone-15-hero.jpg',
  iphone15: '/images/iphone-official/iphone-15-hero.jpg',
  iphone14promax: '/images/iphone-official/iphone-14-pro-max-deep-purple.jpg',
  iphone14pro: '/images/iphone-official/iphone-14-pro-max-deep-purple.jpg',
  iphone14plus: '/images/iphone-official/iphone-14-hero.jpg',
  iphone14: '/images/iphone-official/iphone-14-hero.jpg',
  iphone13promax: '/images/iphone-official/iphone-13-pro-max-geo.jpg',
  iphone13pro: '/images/iphone-official/iphone-13-pro-max-geo.jpg',
  iphone13mini: '/images/iphone-official/iphone-13-design.jpg',
  iphone13: '/images/iphone-official/iphone-13-design.jpg',
  iphone12promax: '/images/iphone-official/iphone-12-pro-max-hero.jpg',
  iphone12pro: '/images/iphone-cutouts/iphone-12-pro-gold-1.webp',
  iphone12mini: '/images/iphone-official/iphone-12-design.jpg',
  iphone12: '/images/iphone-official/iphone-12-design.jpg',
  iphone11promax: '/images/iphone-official/iphone-11-pro-max-hero.jpg',
  iphone11pro: '/images/iphone-11-pro-gold-1.webp',
  iphone11: '/images/iphone-official/iphone-11-family-lineup.jpg',
  iphonese3rdgen: '/images/repair-devices/card-iphone.webp',
  iphonese2ndgen: '/images/repair-devices/card-iphone.webp',
  iphonexsmax: '/images/iphone-cutouts/iphone-xs-max-gold-1.webp',
  iphonexs: '/images/iphone-official/iphone-xs-max-hero.jpg',
  iphonexr: '/images/iphone-official/iphone-xr-white.jpg',
  iphonex: '/images/repair-devices/card-iphone.webp',
}
const swatchFor = (value: string) => {
  const color = value.toLowerCase()
  if (/black|أسود|ليل/.test(color)) return '#202127'
  if (/burgundy|برغندي/.test(color)) return '#9b4057'
  if (/orange|برتقالي/.test(color)) return '#e47d43'
  if (/blue|أزرق|جليدي/.test(color)) return '#6d93c7'
  if (/green|sage|أخضر/.test(color)) return '#91a68b'
  if (/pink|وردي|لافندر|موف/.test(color)) return '#bd91bd'
  if (/gold|ذهبي|صحراوي|طبيعي/.test(color)) return '#c9a25f'
  if (/silver|فضي|أبيض|نجمي/.test(color)) return '#c7cbd2'
  return '#c7cbd2'
}

export default function ModelSelector({ products }: { products: Product[] }) {
  const english = useSiteLanguage() === 'en'
  const [selectedModel, setSelectedModel] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const models = useMemo(() => {
    // Known owner hides govern this static surface: only models that
    // are actually in the (server-merged, hide-aware) products list
    // may appear. The static preview/colour data below only enriches
    // those models — it never resurrects a hidden one. Cold limit:
    // before the first successful catalog read the list is the
    // static quote-only catalog (see server-catalog.ts).
    const presentKeys = new Set<string>()
    for (const product of products) {
      for (const label of [product.model, product.device_model, product.name]) {
        if (label?.trim()) presentKeys.add(normalize(label))
      }
      presentKeys.add(normalize(product.slug.replace(/^model-/, '').replace(/-/g, ' ')))
    }
    const isPresent = (name: string) => presentKeys.has(normalize(name))
    const list = new Map<string, { name: string; previews: typeof modelPreviewImages[number][]; products: Product[]; fallbackImage?: string }>()
    for (const preview of modelPreviewImages) {
      if (!isPresent(preview.name)) continue
      const key = normalize(preview.name)
      const entry = list.get(key) ?? { name: preview.name, previews: [], products: [], fallbackImage: modelImages[key] }
      entry.previews.push(preview)
      list.set(key, entry)
    }
    for (const device of IPHONE_MODELS) {
      if (!isPresent(device.name)) continue
      const key = normalize(device.name)
      const entry = list.get(key) ?? { name: device.name, previews: [], products: [], fallbackImage: modelImages[key] }
      list.set(key, entry)
    }
    for (const product of products) {
      const name = (product.model || product.device_model || '').trim()
      if (!name) continue
      const key = normalize(name)
      const entry = list.get(key) ?? { name, previews: [], products: [], fallbackImage: modelImages[key] }
      entry.products.push(product)
      list.set(key, entry)
    }
    return [...list.entries()].map(([id, entry]) => ({ id, ...entry })).sort((a, b) => {
      const generation = (name: string) => Number(name.match(/iPhone\s+(\d+)/i)?.[1] ?? (/iPhone\s+(Air|Duo)/i.test(name) ? 18 : /iPhone\s+SE/i.test(name) ? 9 : 8))
      return generation(b.name) - generation(a.name) || a.name.localeCompare(b.name, 'en', { numeric: true })
    })
  }, [products])
  const model = models.find(item => item.id === selectedModel) ?? models[0]
  const colors = useMemo(() => {
    if (!model) return []
    const result = new Map<string, { label: string; englishLabel: string; image?: string; catalogColor?: string }>()
    for (const preview of model.previews) result.set(normalize(preview.color), { label: preview.ar, englishLabel: preview.en, image: preview.image })
    const device = IPHONE_MODELS.find(item => normalize(item.name) === model.id)
    for (const label of device?.colors ?? []) {
      const match = model.previews.find(item => [item.color, item.en, item.ar].some(value => normalize(value) === normalize(label)))
      const id = match ? normalize(match.color) : normalize(label)
      const previous = result.get(id)
      result.set(id, { label: match?.ar ?? arabicColor(label), englishLabel: match?.en ?? label, image: previous?.image ?? model.fallbackImage, catalogColor: previous?.catalogColor })
    }
    const catalogEntry = MODEL_CATALOG.find(item => normalize(item.name) === model.id)
    for (const catalogColor of catalogEntry?.colors ?? []) {
      if (catalogColor.id === 'multi' || catalogColor.id === 'uncertain') continue
      const id = normalize(catalogColor.id)
      const previous = result.get(id)
      result.set(id, {
        label: catalogColor.ar,
        englishLabel: catalogColor.en,
        image: catalogColor.images[0]?.src ?? previous?.image,
        catalogColor: previous?.catalogColor,
      })
    }
    for (const product of model.products) {
      if (!product.color) continue
      const key = normalize(product.color)
      const known = model.previews.find(p => [p.color, p.en, p.ar].some(c => normalize(c) === key))
      const id = known ? normalize(known.color) : key
      const previous = result.get(id)
      result.set(id, { label: previous?.label ?? arabicColor(product.color), englishLabel: previous?.englishLabel ?? product.color, image: product.image_url ?? product.images?.[0] ?? previous?.image ?? model.fallbackImage, catalogColor: product.color })
    }
    return [...result.entries()].map(([id, value]) => ({ id, ...value }))
  }, [model])
  const color = colors.find(item => item.id === selectedColor) ?? colors[0]
  if (!model) return null
  const modelIndex = models.findIndex(item => item.id === model.id)
  const moveModel = (delta: number) => {
    const next = models[(modelIndex + delta + models.length) % models.length]
    if (next) { setSelectedModel(next.id); setSelectedColor('') }
  }
  const query = new URLSearchParams({ search: model.name })
  if (color?.catalogColor) query.set('color', color.catalogColor)

  return <section className="boox-model-selector" dir={english ? 'ltr' : 'rtl'} aria-label={english ? 'Choose a model and colour' : 'اختار الموديل واللون'}>
    <div className="boox-model-selector-controls">
      <h2>{english ? 'Choose your iPhone and colour' : 'اختار موبايلك ولونه'}</h2>
      <label>{english ? 'Model' : 'الموديل'}
        <select value={model.id} onChange={event => { setSelectedModel(event.target.value); setSelectedColor('') }}>
          {models.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      {models.length > 1 && <div className="glass-nav" aria-label={english ? 'Browse models' : 'التنقل بين الموديلات'}>
        <button type="button" onClick={() => moveModel(-1)} aria-label={english ? 'Previous model' : 'الموديل اللي قبله'}><ChevronRight size={18} /></button>
        <button type="button" onClick={() => moveModel(1)} aria-label={english ? 'Next model' : 'الموديل اللي بعده'}><ChevronLeft size={18} /></button>
      </div>}
      <label>{english ? 'Colour' : 'اللون'}
        <select value={color?.id ?? ''} disabled={!colors.length} onChange={event => setSelectedColor(event.target.value)}>
          {!colors.length && <option value="">{english ? 'No colours listed' : 'مفيش ألوان مسجلة'}</option>}
          {colors.map(item => <option key={item.id} value={item.id}>{english ? item.englishLabel : item.label}</option>)}
        </select>
      </label>
      {colors.length > 0 && <div className="glass-nav" aria-label={english ? 'Quick colour selection' : 'اختيار سريع للون'}>
        {colors.map(item => <button type="button" key={item.id} aria-pressed={color?.id === item.id} onClick={() => setSelectedColor(item.id)}><i className="boox-model-color-dot" aria-hidden="true" style={{ backgroundColor: swatchFor(item.label) }} />{english ? item.englishLabel : item.label}</button>)}
      </div>}
      <Link className="boox-primary-action" href={'/products?' + query.toString()}>{english ? 'Show me the devices' : 'ورّيني المنتجات'}</Link>
    </div>
    <div className="boox-model-selector-preview" aria-live="polite">
      {color?.image ? <StoreImage key={`${model.id}-${color.id}`} className="boox-model-selector-image" src={color.image} alt={model.name + ' ' + (english ? color.englishLabel : color.label)} width={420} height={420} sizes="(max-width: 700px) 75vw, 360px" /> : <span>{english ? 'Image not available yet' : 'الصورة مش متاحة للموديل ده لسه'}</span>}
      <strong>{model.name} {color && (english ? color.englishLabel : color.label)}</strong>
    </div>
  </section>
}
