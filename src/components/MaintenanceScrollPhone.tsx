'use client'

import Image from 'next/image'
import { motion, useMotionValue, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

const finishes = [
  { src: '/images/maintenance/iphone-18-pro-max-burgundy.webp', name: 'برغندي' },
  { src: '/images/maintenance/iphone-18-pro-max-black.webp', name: 'أسود' },
  { src: '/images/maintenance/iphone-18-pro-max-glacier.webp', name: 'جليدي' },
  { src: '/images/maintenance/iphone-18-pro-max-silver.webp', name: 'فضي' },
]

export default function MaintenanceScrollPhone({ language = 'ar' }: { language?: 'ar' | 'en' }) {
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  // Own matchMedia listener: framer-motion's useReducedMotion never
  // updates after first render, so toggling the OS setting mid-session
  // would leave the CSS unpinned while the JS kept animating.
  const [reducedMotion, setReducedMotion] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  // Progress is measured over the pinned phase itself — from the moment
  // the stage sticks under the header until it releases — not over the
  // whole pass through the viewport. The old viewport-wide mapping
  // spread the motion over ~3.5x the pinned distance with long flat
  // plateaus, so on a phone the hero read as a fixed picture (measured:
  // 24px of phone drift across the entire pinned scroll). Mapping 0→1
  // to the pinned range makes every touch-scroll pixel move the phone,
  // the backdrop words and the orbit, 1:1 with the finger.
  const progress = useMotionValue(0)
  useEffect(() => {
    if (reducedMotion) {
      progress.set(0)
      return
    }
    let frame = 0
    // Pin geometry cached between resizes; per scroll frame only the
    // track's live rect is read.
    let pinTop = 0
    let range = 0
    const measure = () => {
      const trackEl = track.current
      const stageEl = stage.current
      if (!trackEl || !stageEl) return
      pinTop = Number.parseFloat(getComputedStyle(stageEl).top) || 0
      range = trackEl.offsetHeight - stageEl.offsetHeight
    }
    const update = () => {
      frame = 0
      const trackEl = track.current
      if (!trackEl) return
      if (range <= 0) {
        progress.set(0)
        return
      }
      const travelled = pinTop - trackEl.getBoundingClientRect().top
      progress.set(Math.min(1, Math.max(0, travelled / range)))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onResize = () => {
      measure()
      schedule()
    }
    measure()
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', onResize)
    }
  }, [progress, reducedMotion])

  // Continuous sway with a flip at each finish change — no segment
  // where the phone sits still while the page scrolls under it.
  const rotateY = useTransform(
    progress,
    [0, 0.13, 0.19, 0.25, 0.251, 0.31, 0.38, 0.44, 0.5, 0.501, 0.56, 0.63, 0.69, 0.75, 0.751, 0.81, 0.9, 1],
    [-26, 10, 16, 90, -90, -16, 0, 16, 90, -90, -16, 0, 16, 90, -90, -16, 6, 20],
  )
  const rotateZ = useTransform(progress, [0, 1], [-3.5, 3.5])
  // Tail kept inside the stage on desktop too (520px phone in a
  // ~668px stage): end scale/Y must not clip the phone's top.
  const scale = useTransform(progress, [0, 0.5, 1], [0.9, 1, 1.02])
  const phoneY = useTransform(progress, [0, 1], [42, -26])
  const phoneX = useTransform(progress, [0, 1], [-12, 12])
  const wordX = useTransform(progress, [0, 1], [190, -190])
  const reverseWordX = useTransform(progress, [0, 1], [-190, 190])
  const wordY = useTransform(progress, [0, 1], [34, -34])
  const reverseWordY = useTransform(progress, [0, 1], [-26, 26])
  const orbitRotate = useTransform(progress, [0, 1], [-18, 4])
  const orbitScale = useTransform(progress, [0, 1], [0.92, 1.08])
  const opacities = [
    useTransform(progress, [0, 0.25, 0.251], [1, 1, 0]),
    useTransform(progress, [0, 0.25, 0.251, 0.5, 0.501], [0, 0, 1, 1, 0]),
    useTransform(progress, [0, 0.5, 0.501, 0.75, 0.751], [0, 0, 1, 1, 0]),
    useTransform(progress, [0, 0.75, 0.751, 1], [0, 0, 1, 1]),
  ]

  return (
    <section
      ref={track}
      className="maintenance-scroll-track"
      aria-label={language === 'en' ? 'iPhone 18 Pro Max finish changes as you scroll' : 'عرض iPhone 18 Pro Max يتغير مع التمرير'}
    >
      <div className="maintenance-scroll-stage" ref={stage}>
        <motion.span className="maintenance-scroll-word maintenance-scroll-word-top" style={{ x: reducedMotion ? 0 : wordX, y: reducedMotion ? 0 : wordY }} aria-hidden="true">
          iPhone 18
        </motion.span>
        <motion.span className="maintenance-scroll-word maintenance-scroll-word-bottom" style={{ x: reducedMotion ? 0 : reverseWordX, y: reducedMotion ? 0 : reverseWordY }} aria-hidden="true">
          PRO MAX
        </motion.span>
        <motion.div className="maintenance-scroll-orbit" style={{ rotateX: 70, rotate: reducedMotion ? -9 : orbitRotate, scale: reducedMotion ? 1 : orbitScale }} aria-hidden="true" />
        <motion.div
          className="maintenance-scroll-phone"
          style={{
            rotateY: reducedMotion ? 0 : rotateY,
            rotateZ: reducedMotion ? 0 : rotateZ,
            scale: reducedMotion ? 1 : scale,
            x: reducedMotion ? 0 : phoneX,
            y: reducedMotion ? 0 : phoneY,
            transformPerspective: 1200,
          }}
        >
          {finishes.map((finish, index) => (
            <motion.div
              className="maintenance-scroll-phone-layer"
              key={finish.name}
              style={{ opacity: reducedMotion ? (index === 0 ? 1 : 0) : opacities[index] }}
            >
              <Image
                src={finish.src}
                alt={index === 0 ? (language === 'en' ? 'iPhone 18 Pro Max in burgundy, front and back' : 'iPhone 18 Pro Max باللون البرغندي من الأمام والخلف') : ''}
                fill
                priority={index === 0}
                sizes="(max-width: 680px) 82vw, (max-width: 1100px) 54vw, 520px"
              />
            </motion.div>
          ))}
        </motion.div>
        <div className="maintenance-scroll-caption" aria-live="off">
          <span>iPhone 18 Pro Max</span>
          <span>{language === 'en' ? 'Scroll to explore the finishes' : 'مرّر الصفحة لمشاهدة الألوان'}</span>
        </div>
      </div>
    </section>
  )
}
