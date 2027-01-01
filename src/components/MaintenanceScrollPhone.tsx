'use client'

import Image from 'next/image'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { useRef } from 'react'

const finishes = [
  { src: '/images/maintenance/iphone-18-pro-max-burgundy.webp', name: 'برغندي' },
  { src: '/images/maintenance/iphone-18-pro-max-black.webp', name: 'أسود' },
  { src: '/images/maintenance/iphone-18-pro-max-glacier.webp', name: 'جليدي' },
  { src: '/images/maintenance/iphone-18-pro-max-silver.webp', name: 'فضي' },
]

export default function MaintenanceScrollPhone({ language = 'ar' }: { language?: 'ar' | 'en' }) {
  const track = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: track, offset: ['start end', 'end start'] })
  const progress = useSpring(scrollYProgress, { stiffness: 110, damping: 26, mass: 0.55 })

  const rotateY = useTransform(
    progress,
    [0, 0.21, 0.25, 0.251, 0.29, 0.46, 0.5, 0.501, 0.54, 0.71, 0.75, 0.751, 0.79, 1],
    [-24, 0, 90, -90, 0, 0, 90, -90, 0, 0, 90, -90, 0, 20],
  )
  const scale = useTransform(progress, [0, 0.21, 1], [0.82, 1, 1.08])
  const wordX = useTransform(progress, [0, 1], [150, -180])
  const reverseWordX = useTransform(progress, [0, 1], [-150, 180])
  // Visible parallax through the whole scroll pass: the phone drifts
  // down while the backdrop words drift the other way, so the hero
  // never reads as a fixed picture while the page moves under it.
  const phoneY = useTransform(progress, [0, 1], [-42, 42])
  const wordY = useTransform(progress, [0, 1], [26, -26])
  const reverseWordY = useTransform(progress, [0, 1], [-18, 18])
  const orbitRotate = useTransform(progress, [0, 1], [-16, -2])
  const orbitScale = useTransform(progress, [0, 1], [0.94, 1.06])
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
      <div className="maintenance-scroll-stage">
        <motion.span className="maintenance-scroll-word maintenance-scroll-word-top" style={{ x: reducedMotion ? 0 : wordX, y: reducedMotion ? 0 : wordY }} aria-hidden="true">
          iPhone 18
        </motion.span>
        <motion.span className="maintenance-scroll-word maintenance-scroll-word-bottom" style={{ x: reducedMotion ? 0 : reverseWordX, y: reducedMotion ? 0 : reverseWordY }} aria-hidden="true">
          PRO MAX
        </motion.span>
        <motion.div className="maintenance-scroll-orbit" style={{ rotateX: 70, rotate: reducedMotion ? -9 : orbitRotate, scale: reducedMotion ? 1 : orbitScale }} aria-hidden="true" />
        <motion.div
          className="maintenance-scroll-phone"
          style={{ rotateY: reducedMotion ? 0 : rotateY, scale: reducedMotion ? 1 : scale, y: reducedMotion ? 0 : phoneY, transformPerspective: 1200 }}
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
