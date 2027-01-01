'use client'

import StoreImage from '@/components/StoreImage'
import Link from 'next/link'
import { ArrowLeft, Wrench } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

const showcases = [
  { color: 'Burgundy', ar: 'برغندي', image: '/images/iphone-official/iphone-18-pro-burgundy-finish.png', glow: '#a64b67' },
  { color: 'Silver', ar: 'فضي', image: '/images/iphone-official/iphone-18-pro-silver-finish.png', glow: '#8999ad' },
  { color: 'Glacier', ar: 'جليدي', image: '/images/iphone-official/iphone-18-pro-glacier-finish.png', glow: '#538bac' },
  { color: 'Black', ar: 'أسود', image: '/images/iphone-official/iphone-18-pro-black-finish.png', glow: '#73778a' },
]
export default function Hero({ showcaseVisible = true }: { showcaseVisible?: boolean }) {
  const language = useSiteLanguage()
  const [selected, setSelected] = useState(0)
  const showcase = showcases[selected]
  const heroProduct = useRef<HTMLDivElement>(null)
  const primaryAction = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const tiltNode = heroProduct.current
    const magneticNode = primaryAction.current
    if (!tiltNode || !magneticNode || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const finePointer = window.matchMedia('(pointer: fine)')
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let pointerX = 0
    let pointerY = 0
    const onTiltMove = (event: PointerEvent) => {
      if (!finePointer.matches) return
      pointerX = event.clientX
      pointerY = event.clientY
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const rect = tiltNode.getBoundingClientRect()
        const x = (pointerX - rect.left) / rect.width - 0.5
        const y = (pointerY - rect.top) / rect.height - 0.5
        tiltNode.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`
      })
    }
    const resetTilt = () => { tiltNode.style.transform = '' }
    const onMagneticMove = (event: PointerEvent) => {
      if (!finePointer.matches) return
      const rect = magneticNode.getBoundingClientRect()
      const x = (event.clientX - rect.left - rect.width / 2) * 0.12
      const y = (event.clientY - rect.top - rect.height / 2) * 0.12
      magneticNode.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }
    const resetMagnetic = () => { magneticNode.style.transform = '' }
    const onMotionPreferenceChange = () => {
      if (motionPreference.matches) {
        resetTilt()
        resetMagnetic()
      }
    }
    tiltNode.addEventListener('pointermove', onTiltMove)
    tiltNode.addEventListener('pointerleave', resetTilt)
    magneticNode.addEventListener('pointermove', onMagneticMove)
    magneticNode.addEventListener('pointerleave', resetMagnetic)
    motionPreference.addEventListener('change', onMotionPreferenceChange)
    return () => {
      cancelAnimationFrame(frame)
      tiltNode.removeEventListener('pointermove', onTiltMove)
      tiltNode.removeEventListener('pointerleave', resetTilt)
      magneticNode.removeEventListener('pointermove', onMagneticMove)
      magneticNode.removeEventListener('pointerleave', resetMagnetic)
      motionPreference.removeEventListener('change', onMotionPreferenceChange)
    }
  }, [])

  const en = language === 'en'

  return (
    <section id="home" className="boox-hero" dir={en ? 'ltr' : 'rtl'} aria-labelledby="home-title">
      <div className="boox-hero-copy">
        <p className="boox-hero-brand">{en ? 'BOOX STORE · APPLE EXPERIENCE' : 'بوكس ستور · اختار براحتك'}</p>
        <h1 id="home-title">
          {en ? <>Your next device,<br /><span className="boox-hero-highlight">chosen with care.</span></> : <>آيفونك الجاي،<br /><span className="boox-hero-highlight">على مزاجك.</span></>}
        </h1>
        <p className="boox-hero-description">
          {en ? 'Explore available Apple devices, compare your options, or send us a repair request.' : 'لفّ على الأجهزة المتاحة وقارن براحتك. محتاج صيانة؟ ابعتلنا تفاصيل جهازك من هنا.'}
        </p>
        <div className="boox-hero-actions">
          <Link ref={primaryAction} href="/products" className="boox-primary-action">
            {en ? 'Browse devices' : 'شوف الأجهزة'} <ArrowLeft size={18} aria-hidden="true" />
          </Link>
          <Link href="/maintenance" className="boox-secondary-action">
            <Wrench size={17} aria-hidden="true" /> {en ? 'Request repair' : 'عايز صيانة؟'}
          </Link>
        </div>
      </div>
      {showcaseVisible && <div className="boox-showcase" style={{ '--showcase-glow': showcase.glow } as React.CSSProperties}>
        <div className="boox-showcase-top"><span>BOOX / STUDIO</span><span dir="ltr">0{selected + 1} / 0{showcases.length}</span></div>
        <div ref={heroProduct} className="boox-hero-product">
          <StoreImage key={showcase.image} src={showcase.image}
            alt={'iPhone 18 Pro · ' + (en ? showcase.color : showcase.ar)}
            width={600} height={600} priority={selected === 0}
            sizes="(max-width: 760px) 80vw, 42vw" className="boox-hero-image" />
        </div>
        <div className="boox-showcase-controls">
          <span aria-live="polite" dir="auto">iPhone 18 Pro · {en ? showcase.color : showcase.ar}</span>
          <div className="boox-showcase-swatches" aria-label={en ? 'Preview color' : 'معاينة اللون'}>
            {showcases.map((item, index) => <button key={item.color} type="button"
              aria-label={en ? item.color : item.ar} aria-pressed={index === selected}
              onClick={() => setSelected(index)} style={{ '--swatch': item.glow } as React.CSSProperties} />)}
          </div>
        </div>
      </div>}
    </section>
  )
}
