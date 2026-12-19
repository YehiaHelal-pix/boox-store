'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Wrench } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

export default function Hero() {
  const language = useSiteLanguage()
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
          {en ? <>Your next device,<br /><span className="boox-hero-highlight">chosen with care.</span></> : <>آيفونك،<br /><span className="boox-hero-highlight">اختاره على مزاجك.</span></>}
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
      <div ref={heroProduct} className="boox-hero-product" aria-label={en ? 'iPhone 18 Pro in burgundy' : 'iPhone 18 Pro باللون البرغندي'}>
        <div className="boox-hero-orbit" aria-hidden="true"><span className="boox-hero-orbit-dot" /></div>
        <div className="boox-hero-disc" />
        <Image
          src="/images/iphone-official/iphone-18-pro-hero-2up.jpg"
          alt={en ? 'iPhone 18 Pro from the front and back, in burgundy' : 'iPhone 18 Pro من الأمام والخلف بلون برغندي'}
          width={768}
          height={512}
          priority
          sizes="(max-width: 760px) 90vw, 48vw"
          className="boox-hero-image"
        />
      </div>
    </section>
  )
}
