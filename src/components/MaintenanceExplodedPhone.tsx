'use client'

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { useRef, useState } from 'react'

export default function MaintenanceExplodedPhone() {
  const sceneRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const [phase, setPhase] = useState(0)
  const { scrollYProgress } = useScroll({
    target: sceneRef,
    offset: ['start end', 'end start'],
  })

  useMotionValueEvent(scrollYProgress, 'change', value => {
    const next = value < 0.11 ? 0 : value < 0.23 ? 1 : value < 0.36 ? 2 : value < 0.47 ? 3 : 4
    setPhase(previous => previous === next ? previous : next)
  })
  const cameraX = useTransform(scrollYProgress, [0, 0.025, 0.105, 0.62], [0, 0, -76, -76])
  const cameraY = useTransform(scrollYProgress, [0, 0.025, 0.105, 0.62], [0, 0, -82, -82])
  const cameraR = useTransform(scrollYProgress, [0, 0.025, 0.105, 0.62], [0, 0, -14, -14])
  const displayX = useTransform(scrollYProgress, [0, 0.11, 0.23, 0.62], [0, 0, 130, 130])
  const displayY = useTransform(scrollYProgress, [0, 0.11, 0.23, 0.62], [0, 0, -36, -36])
  const displayR = useTransform(scrollYProgress, [0, 0.11, 0.23, 0.62], [0, 0, 9, 9])
  const shellX = useTransform(scrollYProgress, [0, 0.23, 0.36, 0.62], [0, 0, -118, -118])
  const shellY = useTransform(scrollYProgress, [0, 0.23, 0.36, 0.62], [0, 0, 30, 30])
  const shellR = useTransform(scrollYProgress, [0, 0.23, 0.36, 0.62], [0, 0, -8, -8])
  const batteryX = useTransform(scrollYProgress, [0, 0.35, 0.47, 0.62], [0, 0, 82, 82])
  const batteryY = useTransform(scrollYProgress, [0, 0.35, 0.47, 0.62], [0, 0, 84, 84])
  const boardX = useTransform(scrollYProgress, [0, 0.43, 0.55, 0.62], [0, 0, -56, -56])
  const boardY = useTransform(scrollYProgress, [0, 0.43, 0.55, 0.62], [0, 0, -48, -48])
  const calloutOpacity = useTransform(scrollYProgress, [0.22, 0.32, 0.55, 0.62], [0, 1, 1, 1])

  const move = (value: MotionValue<number>): number | MotionValue<number> => reduceMotion ? 0 : value
  const show = (value: MotionValue<number>) => reduceMotion ? 0 : value

  return (
    <div
      ref={sceneRef}
      className="boox-maintenance-visual boox-exploded-scene"
      role="img"
      aria-label="رسم تقني لهاتف iPhone 18 Pro Max، تنفصل فيه الشاشة والغطاء والبطارية والكاميرات مع التمرير"
    >
      <div className="boox-explode-halo" aria-hidden="true" />
      <div className="boox-explode-stage">
        <svg className="boox-precision-device" viewBox="0 0 620 580" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="frame-metal" x1="190" y1="70" x2="440" y2="470" gradientUnits="userSpaceOnUse">
              <stop stopColor="#DDE3EC"/><stop offset=".18" stopColor="#626B7B"/><stop offset=".5" stopColor="#171C26"/><stop offset=".82" stopColor="#858D9B"/><stop offset="1" stopColor="#323946"/>
            </linearGradient>
            <linearGradient id="rear-glass" x1="230" y1="80" x2="390" y2="450" gradientUnits="userSpaceOnUse">
              <stop stopColor="#C66A7D"/><stop offset=".36" stopColor="#76283C"/><stop offset=".72" stopColor="#451522"/><stop offset="1" stopColor="#A43D55"/>
            </linearGradient>
            <linearGradient id="display-glass" x1="218" y1="76" x2="410" y2="470" gradientUnits="userSpaceOnUse">
              <stop stopColor="#313B50"/><stop offset=".34" stopColor="#121722"/><stop offset=".68" stopColor="#090C12"/><stop offset="1" stopColor="#1C2230"/>
            </linearGradient>
            <linearGradient id="battery-fill" x1="260" y1="180" x2="370" y2="390" gradientUnits="userSpaceOnUse">
              <stop stopColor="#414A58"/><stop offset="1" stopColor="#171B23"/>
            </linearGradient>
            <linearGradient id="board-fill" x1="310" y1="120" x2="390" y2="245" gradientUnits="userSpaceOnUse">
              <stop stopColor="#B78C59"/><stop offset=".2" stopColor="#416A5E"/><stop offset="1" stopColor="#142B2A"/>
            </linearGradient>
            <radialGradient id="lens-glass" cx="0" cy="0" r="1" gradientTransform="matrix(30 30 -30 30 0 0)" gradientUnits="userSpaceOnUse">
              <stop stopColor="#89D8E7"/><stop offset=".25" stopColor="#263A52"/><stop offset=".62" stopColor="#090E18"/><stop offset="1" stopColor="#4A2533"/>
            </radialGradient>
            <filter id="device-shadow" x="90" y="20" width="470" height="540" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
              <feGaussianBlur stdDeviation="14"/>
            </filter>
            <filter id="piece-shadow" x="120" y="30" width="430" height="500" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
              <feDropShadow dx="0" dy="18" stdDeviation="14" floodColor="#000" floodOpacity=".48"/>
            </filter>
          </defs>

          <ellipse cx="315" cy="490" rx="142" ry="28" fill="#000" opacity=".28" filter="url(#device-shadow)"/>
          <circle cx="312" cy="274" r="232" stroke="#A7C8E4" strokeOpacity=".1"/>
          <circle cx="312" cy="274" r="190" stroke="#A7C8E4" strokeOpacity=".07" strokeDasharray="2 12"/>

          {/* Front glass and display */}
          <motion.g style={{ x: move(displayX), y: move(displayY), rotate: move(displayR), transformOrigin: 'center' }} filter="url(#piece-shadow)">
            <rect x="209" y="68" width="206" height="400" rx="39" fill="url(#frame-metal)" stroke="#E4E8EF" strokeOpacity=".72"/>
            <rect x="216" y="75" width="192" height="386" rx="33" fill="url(#display-glass)" stroke="#F7FAFF" strokeOpacity=".32"/>
            <path d="M235 103c36-14 72-18 108-8 20 6 36 18 47 33" stroke="#CBDBF7" strokeOpacity=".18" strokeWidth="2"/>
            <path d="M230 360c54-46 117-62 173-36" stroke="#BBA6FF" strokeOpacity=".16" strokeWidth="12" strokeLinecap="round"/>
            <path d="M234 374c42-34 92-46 135-36" stroke="#75D4E7" strokeOpacity=".16" strokeWidth="5" strokeLinecap="round"/>
            <rect x="270" y="88" width="83" height="24" rx="12" fill="#020307"/>
            <circle cx="338" cy="100" r="4" fill="#1C2A3E"/>
            <path d="M226 137v220" stroke="#FFF" strokeOpacity=".08" strokeWidth="1.5"/>
          </motion.g>

          {/* Precision midframe and screw points */}
          <motion.g style={{ x: move(boardX), y: move(boardY) }} filter="url(#piece-shadow)">
            <rect x="205" y="64" width="214" height="408" rx="41" fill="url(#frame-metal)" stroke="#E7ECF4" strokeOpacity=".7"/>
            <rect x="215" y="74" width="194" height="388" rx="33" fill="#171C25" stroke="#080A0F" strokeWidth="3"/>
            <path d="M225 96v344M399 96v344" stroke="#C1C9D7" strokeOpacity=".45" strokeWidth="4"/>
            <path d="M207 150h8M207 199h8M409 173h10M409 230h10M409 286h10" stroke="#DCE1EA" strokeWidth="3" strokeLinecap="round"/>
            {[{x:226,y:88},{x:398,y:88},{x:226,y:448},{x:398,y:448}].map((p,i)=><g key={i}><circle cx={p.x} cy={p.y} r="4" fill="#B8C0CD"/><path d={`M${p.x-2} ${p.y}h4`} stroke="#303743" strokeWidth="1"/></g>)}
          </motion.g>

          {/* Main logic board and connector ribbons */}
          <motion.g style={{ x: move(boardX), y: move(boardY), rotate: move(shellR) }}>
            <path d="M321 115h54l22 18v94l-17 18h-56l-19-20v-88z" fill="url(#board-fill)" stroke="#D2B483" strokeWidth="2"/>
            <rect x="336" y="135" width="42" height="35" rx="5" fill="#161B22" stroke="#B79869"/>
            <rect x="326" y="181" width="57" height="42" rx="6" fill="#1B242A" stroke="#B79869"/>
            <path d="M331 143h-10v24h10m47 5h12v22h-7m-50 14h-15v18h16m50-3h14v15h-15" stroke="#D5B775" strokeWidth="2"/>
            <path d="M345 149h23m-30 45h34m-23 13h24" stroke="#69CDBB" strokeOpacity=".7" strokeWidth="2"/>
            <rect x="314" y="241" width="67" height="11" rx="3" fill="#D6AA69"/>
            <rect x="327" y="258" width="49" height="7" rx="3" fill="#AFC4D0"/>
          </motion.g>

          {/* Battery pack */}
          <motion.g style={{ x: move(batteryX), y: move(batteryY), rotate: move(shellR) }} filter="url(#piece-shadow)">
            <rect x="230" y="161" width="166" height="232" rx="20" fill="#07090D" stroke="#A7B0BD" strokeWidth="3"/>
            <rect x="238" y="169" width="150" height="216" rx="15" fill="url(#battery-fill)" stroke="#818B99" strokeOpacity=".75"/>
            <rect x="250" y="181" width="126" height="190" rx="11" fill="#202630" stroke="#596473"/>
            <path d="M262 194h102M262 358h102" stroke="#B9C3CF" strokeOpacity=".4"/>
            <rect x="283" y="175" width="52" height="8" rx="4" fill="#C5CDD6"/>
            <path d="M299 247v46m-23-23h46" stroke="#D4DBE4" strokeWidth="2" strokeLinecap="round" opacity=".72"/>
            <text x="313" y="324" textAnchor="middle" fill="#CBD2DE" fontSize="9" fontWeight="700" letterSpacing="2">BATTERY</text>
            <text x="313" y="340" textAnchor="middle" fill="#858F9F" fontSize="7" letterSpacing="1.4">Li-ion • 18.2 Wh</text>
          </motion.g>

          {/* Burgundy rear enclosure */}
          <motion.g style={{ x: move(shellX), y: move(shellY), rotate: move(shellR) }} filter="url(#piece-shadow)">
            <rect x="210" y="68" width="204" height="400" rx="38" fill="url(#rear-glass)" stroke="#F4A7B7" strokeOpacity=".75" strokeWidth="2"/>
            <rect x="222" y="81" width="180" height="375" rx="30" fill="url(#rear-glass)" stroke="#F6C4CF" strokeOpacity=".25"/>
            <path d="M232 126c48-24 111-31 156-15" stroke="#FFC4CF" strokeOpacity=".15" strokeWidth="2"/>
            <path d="M222 410c43 17 128 20 180-5" stroke="#230913" strokeOpacity=".44" strokeWidth="5"/>
            <circle cx="312" cy="274" r="20" fill="#F6A6B8" fillOpacity=".13"/>
            <path d="M312 259c-11-9-22-2-18 9 3 8 12 10 18 15 7-5 16-7 18-15 4-11-8-18-18-9z" fill="#F8DDE3" fillOpacity=".43"/>
          </motion.g>

          {/* Camera island detaches first */}
          <motion.g style={{ x: move(cameraX), y: move(cameraY), rotate: move(cameraR) }} filter="url(#piece-shadow)">
            <rect x="218" y="80" width="122" height="126" rx="30" fill="#702438" stroke="#D97A8D" strokeWidth="2"/>
            <rect x="224" y="86" width="110" height="114" rx="26" fill="#501B2B" stroke="#EDB1BC" strokeOpacity=".28"/>
            <circle cx="250" cy="111" r="23" fill="#15121A" stroke="#CF8B9A" strokeWidth="3"/>
            <circle cx="250" cy="111" r="16" fill="url(#lens-glass)" stroke="#10131B" strokeWidth="2"/>
            <circle cx="250" cy="111" r="5" fill="#9BE8F3" fillOpacity=".42"/>
            <circle cx="306" cy="111" r="23" fill="#15121A" stroke="#CF8B9A" strokeWidth="3"/>
            <circle cx="306" cy="111" r="16" fill="url(#lens-glass)" stroke="#10131B" strokeWidth="2"/>
            <circle cx="306" cy="111" r="5" fill="#9BE8F3" fillOpacity=".4"/>
            <circle cx="250" cy="164" r="23" fill="#15121A" stroke="#CF8B9A" strokeWidth="3"/>
            <circle cx="250" cy="164" r="16" fill="url(#lens-glass)" stroke="#10131B" strokeWidth="2"/>
            <circle cx="250" cy="164" r="5" fill="#9BE8F3" fillOpacity=".38"/>
            <circle cx="308" cy="163" r="7" fill="#F8DFB2"/>
            <circle cx="327" cy="176" r="5" fill="#11151D" stroke="#A3AAB5" strokeWidth="1"/>
          </motion.g>

          {/* Exploded-view guide marks */}
          <motion.g style={{ opacity: show(calloutOpacity) }}>
            <path d="M105 143h68l24-18M449 161h57l18-16M438 372h72l17 14M102 414h76l26 15" stroke="#A9C9DF" strokeOpacity=".58" strokeWidth="1.4" strokeDasharray="4 5"/>
            <circle cx="197" cy="125" r="3" fill="#9DE5F3"/><circle cx="524" cy="145" r="3" fill="#9DE5F3"/>
            <text x="76" y="134" fill="#B8D7E5" fontSize="10" fontWeight="700" letterSpacing="1.4">CAMERA SYSTEM</text>
            <text x="476" y="177" fill="#B8D7E5" fontSize="10" fontWeight="700" letterSpacing="1.4">DISPLAY</text>
            <text x="480" y="405" fill="#B8D7E5" fontSize="10" fontWeight="700" letterSpacing="1.4">POWER CELL</text>
            <text x="80" y="441" fill="#B8D7E5" fontSize="10" fontWeight="700" letterSpacing="1.4">TITANIUM FRAME</text>
          </motion.g>
        </svg>
      </div>
      <div className="boox-explode-product-label">
        <div className="boox-explode-progress" aria-label="مراحل التفكيك">
          {[0, 1, 2, 3, 4].map(step => <span key={step} data-active={reduceMotion || step <= phase} />)}
        </div>
        <span className="boox-explode-phase" aria-live="off">{['الجهاز مغلق', 'فصل الكاميرا', 'فصل الشاشة', 'فصل الغطاء', 'كشف المكونات الداخلية'][phase]}</span>
        <span>iPhone 18 Pro Max · تفكيك هندسي</span>
        <span className="boox-explode-scroll-hint">{reduceMotion ? 'عرض تقني ثابت للجهاز' : 'اسحب الصفحة وشوف كل طبقة بتطلع لوحدها'}</span>
      </div>
    </div>
  )
}
