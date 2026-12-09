'use client'

import Image from 'next/image'
import Link from 'next/link'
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
        tiltNode.style.transform = `perspective(900px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`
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

  return (
    <section id="home" className="boox-hero" dir={language === 'ar' ? 'rtl' : 'ltr'} aria-labelledby="home-title">
      <div className="boox-hero-copy">
        <p className="boox-hero-brand">Boox Store</p>
        <h1 id="home-title">{language === 'ar' ? <>اختر جهازك<br />على راحتك</> : <>Choose your device<br />with confidence</>}</h1>
        <p className="boox-hero-description">{language === 'ar' ? 'أجهزة وخدمات تختارها من مكان واحد.' : 'Devices and services, all in one place.'}</p>
        <Link ref={primaryAction} href="/iphone/18-pro" className="boox-primary-action">{language === 'ar' ? 'اكتشف iPhone 18 Pro' : 'Explore iPhone 18 Pro'}</Link>
        <Link href="/iphone/18-pro-max" className="mt-3 inline-flex text-sm text-[var(--text-muted)]">{language === 'ar' ? 'iPhone 18 Pro Max' : 'iPhone 18 Pro Max'}</Link>
      </div>
      <div ref={heroProduct} className="boox-hero-product" aria-label="iPhone 18 Pro باللون البرغندي">
        <div className="boox-hero-disc" />
        <Image
          src="/images/iphone-official/iphone-18-pro-hero-burgundy.jpg"
          alt="الجزء الخلفي من iPhone 18 Pro بلون برغندي"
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
