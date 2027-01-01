'use client'

import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { useId, useRef, useState, type ReactNode } from 'react'

type LayerProps = {
  progress: MotionValue<number>
  x: number
  y: number
  children: ReactNode
}

// All parts share one projected plane so their edges stay aligned as they separate.
function Layer({ progress, x, y, children }: LayerProps) {
  const dx = useTransform(progress, [0, 1], [0, x])
  const dy = useTransform(progress, [0, 1], [0, y])
  return <motion.g style={{ x: dx, y: dy }}>
    <g transform="matrix(1 -.23 .16 .91 248 103)">{children}</g>
  </motion.g>
}

function Plate({ fill, edge, inset = false }: { fill: string; edge: string; inset?: boolean }) {
  return <>
    <rect x="4" y="7" width="158" height="306" rx="27" fill={edge} />
    <path d="M158 29l4 7v250q0 20-22 27l-4-7" fill={edge} />
    <rect width="158" height="306" rx="27" fill={fill} stroke="#bfc5d0" strokeOpacity=".55" />
    {inset && <rect x="5" y="5" width="148" height="296" rx="23" fill="none" stroke="#e8ebf2" strokeOpacity=".42" />}
  </>
}

export default function MaintenanceExplodedPhone() {
  const scene = useRef<HTMLDivElement>(null)
  const id = useId().replace(/:/g, '')
  const paint = (name: string) => `url(#${id}-${name})`
  const reduced = useReducedMotion()
  const target = useMotionValue(0.42)
  const smooth = useSpring(target, { stiffness: 105, damping: 24, mass: 0.7 })
  const [stage, setStage] = useState(1)
  const { scrollYProgress } = useScroll({ target: scene, offset: ['start 90%', 'end 15%'] })
  useMotionValueEvent(scrollYProgress, 'change', value => {
    if (reduced) return
    const amount = Math.max(0.28, Math.min(1, (value - 0.08) / 0.72))
    target.set(amount)
    setStage(amount < 0.36 ? 0 : amount < 0.76 ? 1 : 2)
  })
  function chooseStage(index: number) {
    setStage(index)
    target.set([0, 0.48, 1][index])
  }
  const progress = reduced ? target : smooth

  return <section className="repair-assembly-track" ref={scene} aria-label="تفكيك iPhone 18 Pro Max مع التمرير">
    <div className="boox-maintenance-visual boox-exploded-scene repair-assembly">
    <div className="repair-assembly-grid" aria-hidden="true" />
    <div className="repair-assembly-heading" dir="ltr"><span>BOOX LAB</span><span>01 / DEVICE STUDY</span></div>
    <svg className="repair-assembly-svg" viewBox="0 0 690 430" role="img" aria-label="عرض هندسي توضيحي لطبقات هاتف آيفون، الشاشة والبطارية واللوحة والغطاء">
      <defs>
        <linearGradient id={`${id}-shell`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#b87584" /><stop offset=".22" stopColor="#793448" /><stop offset=".67" stopColor="#512031" /><stop offset="1" stopColor="#9c5265" />
        </linearGradient>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#d8dde5" /><stop offset=".23" stopColor="#798391" /><stop offset=".5" stopColor="#343c49" /><stop offset=".8" stopColor="#a2aab5" /><stop offset="1" stopColor="#515a67" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#303e55" /><stop offset=".38" stopColor="#141a29" /><stop offset=".7" stopColor="#090d16" /><stop offset="1" stopColor="#26374c" />
        </linearGradient>
        <linearGradient id={`${id}-cell`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#69717c" /><stop offset=".2" stopColor="#383e48" /><stop offset="1" stopColor="#161b24" />
        </linearGradient>
        <radialGradient id={`${id}-lens`} cx=".38" cy=".32" r=".7">
          <stop stopColor="#91bdcc" /><stop offset=".16" stopColor="#344966" /><stop offset=".43" stopColor="#111b2b" /><stop offset=".7" stopColor="#050910" /><stop offset="1" stopColor="#31394a" />
        </radialGradient>
        <filter id={`${id}-shadow`} x="-35%" y="-25%" width="180%" height="170%">
          <feDropShadow dx="7" dy="12" stdDeviation="8" floodColor="#000" floodOpacity=".45" />
        </filter>
      </defs>
      <ellipse cx="345" cy="385" rx="230" ry="13" fill="#000" opacity=".18" />
      <Layer progress={progress} x={-172} y={-13}>
        <g filter={paint('shadow')}>
          <Plate fill={paint('shell')} edge="#421a29" inset />
          <rect x="11" y="12" width="136" height="78" rx="20" fill="#602537" stroke="#d790a0" strokeOpacity=".7" />
          {[[37, 33], [73, 33], [37, 69]].map(([x, y]) => <g key={x + ':' + y}>
            <circle cx={x} cy={y} r="16" fill="#311b26" stroke="#c58796" strokeWidth="2" />
            <circle cx={x} cy={y} r="12" fill={paint('lens')} stroke="#111722" strokeWidth="2" />
          </g>)}
          <circle cx="116" cy="32" r="6" fill="#e8d9c8" /><circle cx="119" cy="67" r="5" fill="#161922" />
          <path d="M24 112Q82 98 139 105" fill="none" stroke="#f2b2bf" strokeOpacity=".25" />
        </g>
      </Layer>
      <Layer progress={progress} x={-66} y={-20}>
        <g filter={paint('shadow')}>
          <Plate fill={paint('metal')} edge="#303641" />
          <rect x="9" y="9" width="140" height="288" rx="21" fill="#262d37" stroke="#b2bbc6" />
          <path d="M19 28h110v70H19z" fill="#374e49" stroke="#ab916b" strokeWidth="2" />
          <path d="M24 36h30v18H24zm41 0h34v20H65zm-39 28h49v24H26zm60 0h39v24H86z" fill="#171e27" stroke="#76817e" />
          <path d="M19 108h18v155H19zm104-2h14v144h-14z" fill="#56616b" />
          {[22, 136].map(x => [18, 288].map(y => <circle key={x + ':' + y} cx={x} cy={y} r="3" fill="#bbc4cf" stroke="#444b56" />))}
        </g>
      </Layer>
      <Layer progress={progress} x={56} y={6}>
        <g filter={paint('shadow')}>
          <rect x="4" y="5" width="132" height="183" rx="17" fill="#131821" />
          <rect width="132" height="183" rx="17" fill={paint('cell')} stroke="#929aa6" />
          <rect x="8" y="9" width="116" height="165" rx="12" fill="#272d36" stroke="#626c79" />
          <path d="M17 23h98M17 160h98" stroke="#969eaa" strokeOpacity=".45" />
          <path d="M46 0v-10h38V0" fill="#c3a475" />
          <text x="66" y="91" fill="#a8b1be" fontSize="10" textAnchor="middle" letterSpacing="2" fontFamily="system-ui">BATTERY</text>
          <path d="M54 103h24" stroke="#929cab" />
        </g>
      </Layer>
      <Layer progress={progress} x={173} y={18}>
        <g filter={paint('shadow')}>
          <Plate fill={paint('glass')} edge="#242b38" inset />
          <rect x="6" y="6" width="146" height="294" rx="23" fill="#0a101b" stroke="#687485" />
          <path d="M9 224c42-59 81-47 141-122M9 240c47-59 90-53 141-111" fill="none" stroke="#6a83b7" strokeOpacity=".28" strokeWidth="5" />
          <rect x="53" y="14" width="52" height="14" rx="7" fill="#030509" />
          <circle cx="95" cy="21" r="3" fill={paint('lens')} />
          <path d="M50 291h58" stroke="#bfc9d6" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
        </g>
      </Layer>
    </svg>
    <div className="repair-assembly-controls">
      <div className="repair-assembly-steps" aria-label="مراحل العرض">
        {['الجهاز', 'الطبقات', 'المكونات'].map((label, index) =>
          <button key={label} type="button" aria-pressed={stage === index} onClick={() => chooseStage(index)}>{label}</button>)}
      </div>
      <p>{reduced ? 'اختار المرحلة لعرض الأجزاء' : 'اسحب الصفحة أو اختار مرحلة التفكيك'}</p>
    </div>
    </div>
  </section>
}
