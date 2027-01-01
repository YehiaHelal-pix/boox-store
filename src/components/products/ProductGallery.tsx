'use client'
import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, X, Images } from 'lucide-react'

type Props = { images: string[]; productName: string }

export default function ProductGallery({ images, productName }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef<number | null>(null)
  const [active, setActive] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const [failed, setFailed] = useState<string[]>([])
  const list = images.filter((image, index) => Boolean(image) && images.indexOf(image) === index)
  const current = list[active]
  const visible = Boolean(current) && !failed.includes(current)

  const change = (next: number) => {
    if (list.length > 1) setActive((next + list.length) % list.length)
  }
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || !stageRef.current) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - .5
    const y = (event.clientY - rect.top) / rect.height - .5
    stageRef.current.style.setProperty('--tilt-x', (x * 5).toFixed(2) + 'deg')
    stageRef.current.style.setProperty('--tilt-y', (y * -5).toFixed(2) + 'deg')
    stageRef.current.style.setProperty('--shine-x', ((x + .5) * 100).toFixed(1) + '%')
    stageRef.current.style.setProperty('--shine-y', ((y + .5) * 100).toFixed(1) + '%')
  }
  const reset = () => {
    if (!stageRef.current) return
    stageRef.current.style.setProperty('--tilt-x', '0deg')
    stageRef.current.style.setProperty('--tilt-y', '0deg')
    stageRef.current.style.setProperty('--shine-x', '50%')
    stageRef.current.style.setProperty('--shine-y', '50%')
  }

  useEffect(() => {
    if (!zoomed) return
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomed(false)
      if (event.key === 'ArrowRight') setActive((value) => (value - 1 + list.length) % list.length)
      if (event.key === 'ArrowLeft') setActive((value) => (value + 1) % list.length)
    }
    document.addEventListener('keydown', keydown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', keydown)
      document.body.style.overflow = ''
    }
  }, [zoomed, active, list.length])

  return (
    <>
      <section className="boox-product-gallery" aria-label="صور المنتج">
        <div className="boox-gallery-stage-wrap">
          <div className="boox-gallery-aura" aria-hidden="true" />
          <div
            ref={stageRef}
            className="boox-gallery-stage"
            onPointerMove={move}
            onPointerLeave={reset}
            onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null }}
            onTouchEnd={(event) => {
              const start = touchStartX.current
              const end = event.changedTouches[0]?.clientX
              touchStartX.current = null
              if (start === null || typeof end !== 'number') return
              const delta = end - start
              if (Math.abs(delta) > 42) change(active + (delta > 0 ? -1 : 1))
            }}
          >
            <div className="boox-gallery-grid" aria-hidden="true" />
            <div className="boox-gallery-spotlight" aria-hidden="true" />
            <div className="boox-gallery-reflection" aria-hidden="true" />
            {visible ? (
              <button type="button" className="boox-gallery-image-button" onClick={() => setZoomed(true)} aria-label="تكبير صورة المنتج">
                <img
                  key={current}
                  src={current}
                  alt={productName}
                  className="boox-gallery-image"
                  decoding="async"
                  fetchPriority={active === 0 ? 'high' : 'auto'}
                  onError={() => setFailed((old) => old.includes(current) ? old : [...old, current])}
                />
              </button>
            ) : (
              <div className="boox-gallery-empty"><Images size={42} strokeWidth={1.3} /><span>صورة المنتج هتظهر هنا</span></div>
            )}
            <div className="boox-gallery-topline">
              <span className="boox-gallery-counter">{list.length ? (active + 1) + ' / ' + list.length : 'صور المنتج'}</span>
              {visible && <button type="button" className="boox-gallery-zoom" onClick={() => setZoomed(true)} aria-label="عرض الصورة بحجم كبير"><Maximize2 size={17} /></button>}
            </div>
            {list.length > 1 && (
              <>
                <button type="button" className="boox-gallery-arrow boox-gallery-arrow-prev" onClick={() => change(active - 1)} aria-label="الصورة السابقة"><ChevronRight size={22} /></button>
                <button type="button" className="boox-gallery-arrow boox-gallery-arrow-next" onClick={() => change(active + 1)} aria-label="الصورة التالية"><ChevronLeft size={22} /></button>
              </>
            )}
            <div className="boox-gallery-floor" aria-hidden="true" />
          </div>
        </div>
        {list.length > 1 && (
          <div className="boox-gallery-thumbnails" role="group" aria-label="اختيار صورة المنتج">
            {list.map((image, index) => (
              <button key={image + '-' + index} type="button" onClick={() => change(index)} className={'boox-gallery-thumb' + (index === active ? ' is-active' : '')} aria-label={'عرض الصورة ' + (index + 1)} aria-pressed={index === active}>
                <img src={image} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        )}
      </section>
      {zoomed && visible && (
        <div className="boox-gallery-lightbox" role="dialog" aria-modal="true" aria-label="عرض صورة المنتج" onMouseDown={(event) => { if (event.target === event.currentTarget) setZoomed(false) }}>
          <button type="button" className="boox-gallery-lightbox-close" onClick={() => setZoomed(false)} aria-label="إغلاق الصورة"><X size={22} /></button>
          {list.length > 1 && <button type="button" className="boox-gallery-lightbox-prev" onClick={() => change(active - 1)} aria-label="الصورة السابقة"><ChevronRight size={26} /></button>}
          <img src={current} alt={productName} className="boox-gallery-lightbox-image" />
          {list.length > 1 && <button type="button" className="boox-gallery-lightbox-next" onClick={() => change(active + 1)} aria-label="الصورة التالية"><ChevronLeft size={26} /></button>}
          <span className="boox-gallery-lightbox-counter">{active + 1} من {list.length}</span>
        </div>
      )}
    </>
  )
}
