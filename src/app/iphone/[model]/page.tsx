'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useMemo, useState } from 'react'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

const COLORS = [
  { id: 'black', ar: 'أسود', en: 'Black' },
  { id: 'silver', ar: 'فضي', en: 'Silver' },
  { id: 'glacier', ar: 'جليدي', en: 'Glacier' },
  { id: 'burgundy', ar: 'برغندي', en: 'Burgundy' },
] as const

export default function IphoneModelPage() {
  const { model: modelParam } = useParams<{ model: string }>()
  const max = modelParam === '18-pro-max'
  const model = max ? 'iphone-18-pro-max' : 'iphone-18-pro'
  const language = useSiteLanguage()
  const [color, setColor] = useState<(typeof COLORS)[number]['id']>('black')
  const [shot, setShot] = useState<'finish' | 'angle2' | 'angle3' | 'box'>('finish')
  const gallery = useMemo(() => ['finish', 'angle2', 'angle3', 'box'] as const, [])
  const colorLabel = COLORS.find(item => item.id === color)?.[language] ?? color
  const title = max ? 'iPhone 18 Pro Max' : 'iPhone 18 Pro'
  const image = `/images/iphone-official/${model}-${color}-${shot}.${shot === 'finish' ? 'png' : 'jpg'}`
  const copy = language === 'ar'
    ? { choose: 'اختر اللون', view: 'معاينة', finish: 'اللون', angle2: 'زاوية جانبية', angle3: 'الجهة الأمامية', box: 'العلبة', cases: 'جرابات الهاتف', share: 'اختر اللون لمشاهدة الصور الرسمية.' }
    : { choose: 'Choose a color', view: 'Preview', finish: 'Finish', angle2: 'Side view', angle3: 'Front view', box: 'Box', cases: 'Phone cases', share: 'Choose a color to view its official photos.' }

  if (modelParam !== '18-pro' && modelParam !== '18-pro-max') return <main className="boox-shell py-20"><h1>{language === 'ar' ? 'المنتج غير موجود' : 'Product not found'}</h1></main>

  return <main className="boox-shell min-h-screen py-12" dir={language === 'ar' ? 'rtl' : 'ltr'}>
    <div className="mx-auto max-w-6xl">
      <p className="text-sm text-[var(--text-muted)]">{language === 'ar' ? 'آيفون' : 'iPhone'}</p>
      <h1 className="mt-2 text-4xl font-bold">{title}</h1>
      <p className="mt-3 text-[var(--text-muted)]">{copy.share}</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_.9fr]">
        <section className="overflow-hidden rounded-[20px] bg-[#F5F5F7]">
          <div className="relative aspect-square">
            <Image key={image} src={image} alt={`${title} ${colorLabel}`} fill sizes="(max-width: 768px) 100vw, 55vw" className="object-contain p-8" priority />
          </div>
          <div className="flex flex-wrap justify-center gap-2 p-4">
            {gallery.map(item => <button type="button" key={item} onClick={() => setShot(item)} aria-pressed={shot === item} className={`rounded-[14px] px-4 py-2 text-sm ${shot === item ? 'bg-[#121216] text-[#F5F5F7]' : 'bg-white text-[#121216]'}`}>{copy[item]}</button>)}
          </div>
        </section>
        <section>
          <h2 className="text-lg font-semibold">{copy.choose}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {COLORS.map(item => <button type="button" key={item.id} onClick={() => { setColor(item.id); setShot('finish') }} aria-pressed={color === item.id} className={`flex items-center gap-3 rounded-[14px] border p-3 text-start ${color === item.id ? 'border-white/70' : 'border-white/15'}`}>
              <Image src={`/images/iphone-official/${model}-${item.id}-finish.png`} alt="" width={44} height={44} className="h-11 w-11 rounded-full bg-[#F5F5F7] object-contain" />
              <span>{item[language]}</span>
            </button>)}
          </div>
          <p className="mt-4 text-sm text-[var(--text-muted)]">{colorLabel} · {copy[shot]}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/products?model=${encodeURIComponent(title)}`} className="boox-primary-action">{language === 'ar' ? 'عرض الخيارات المتاحة' : 'View available options'}</Link>
            <Link href={`/products?category=cases&search=${encodeURIComponent(title)}`} className="rounded-[14px] border border-white/15 px-5 py-3">{copy.cases}</Link>
          </div>
        </section>
      </div>
    </div>
  </main>
}
