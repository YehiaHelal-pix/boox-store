'use client'

import Image from 'next/image'
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { useRef } from 'react'

const image = '/images/iphone-official/iphone-18-pro-max-burgundy-finish.png'

export default function MaintenanceExplodedPhone() {
  const sceneRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: sceneRef,
    offset: ['start start', 'end start'],
  })

  const baseOpacity = useTransform(scrollYProgress, [0, 0.03, 0.16, 0.3], [1, 1, 0.18, 0.08])
  const cameraX = useTransform(scrollYProgress, [0, 0.06, 0.16, 0.75], [0, 0, -72, -72])
  const cameraY = useTransform(scrollYProgress, [0, 0.06, 0.16, 0.75], [0, 0, -74, -74])
  const cameraRotation = useTransform(scrollYProgress, [0, 0.06, 0.16, 0.75], [0, 0, -13, -13])
  const screenX = useTransform(scrollYProgress, [0, 0.17, 0.29, 0.75], [0, 0, 104, 104])
  const screenY = useTransform(scrollYProgress, [0, 0.17, 0.29, 0.75], [0, 0, -18, -18])
  const screenRotation = useTransform(scrollYProgress, [0, 0.17, 0.29, 0.75], [0, 0, 18, 18])
  const shellX = useTransform(scrollYProgress, [0, 0.3, 0.42, 0.75], [0, 0, -82, -82])
  const shellY = useTransform(scrollYProgress, [0, 0.3, 0.42, 0.75], [0, 0, 28, 28])
  const shellRotation = useTransform(scrollYProgress, [0, 0.3, 0.42, 0.75], [0, 0, -12, -12])
  const coreOpacity = useTransform(scrollYProgress, [0, 0.4, 0.52, 0.75], [0, 0, 1, 1])
  const coreY = useTransform(scrollYProgress, [0, 0.4, 0.52, 0.75], [24, 24, -12, -12])

  const motionValue = (value: MotionValue<number>): number | MotionValue<number> => prefersReducedMotion ? 0 : value
  const staticOpacity = (value: MotionValue<number>): number | MotionValue<number> => prefersReducedMotion ? 1 : value

  return (
    <div
      ref={sceneRef}
      className="boox-maintenance-visual boox-exploded-scene"
      role="img"
      aria-label="مشهد توضيحي لهاتف iPhone 18 Pro Max يتفكك تدريجياً مع التمرير"
    >
      <div className="boox-explode-halo" aria-hidden="true" />
      <div className="boox-explode-stage" aria-hidden="true">
        <motion.div className="boox-explode-base" style={{ opacity: staticOpacity(baseOpacity) }}>
          <Image src={image} alt="" fill priority sizes="(max-width: 680px) 72vw, 34vw" className="boox-explode-image" />
        </motion.div>
        <motion.div className="boox-explode-piece boox-explode-back" style={{ x: motionValue(shellX), y: motionValue(shellY), rotateY: motionValue(shellRotation) }}>
          <Image src={image} alt="" fill sizes="(max-width: 680px) 72vw, 34vw" className="boox-explode-image" />
        </motion.div>
        <motion.div className="boox-explode-piece boox-explode-screen" style={{ x: motionValue(screenX), y: motionValue(screenY), rotateY: motionValue(screenRotation) }}>
          <Image src={image} alt="" fill sizes="(max-width: 680px) 72vw, 34vw" className="boox-explode-image" />
        </motion.div>
        <motion.div className="boox-explode-piece boox-explode-camera" style={{ x: motionValue(cameraX), y: motionValue(cameraY), rotate: motionValue(cameraRotation) }}>
          <Image src={image} alt="" fill sizes="(max-width: 680px) 72vw, 34vw" className="boox-explode-image" />
        </motion.div>
        <motion.div className="boox-explode-core" style={{ opacity: prefersReducedMotion ? 0 : coreOpacity, y: motionValue(coreY) }}>
          <span className="boox-explode-core-line" />
          <span className="boox-explode-core-dot boox-explode-core-dot--one" />
          <span className="boox-explode-core-dot boox-explode-core-dot--two" />
        </motion.div>
      </div>
      <div className="boox-explode-product-label">
        <span>iPhone 18 Pro Max</span>
        <span className="boox-explode-scroll-hint">{prefersReducedMotion ? 'عرض توضيحي للجهاز' : 'انزل بالصفحة وشوفه بيتفكك قطعة قطعة'}</span>
      </div>
    </div>
  )
}
