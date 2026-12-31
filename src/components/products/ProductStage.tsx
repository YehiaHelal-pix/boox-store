'use client'
import { useRef, useState } from 'react'
import StoreImage from '@/components/StoreImage'
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react'

export default function ProductStage({ images, name, english }: { images: string[]; name: string; english: boolean }) {
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const start = useRef<number | null>(null)
  const safeIndex = Math.min(index, Math.max(0, images.length - 1))
  const move = (delta: number) => {
    if (!images.length) return
    setZoom(false)
    setIndex(i => (i + delta + images.length) % images.length)
  }
  return <div className="product-stage" tabIndex={0} aria-label={english ? 'Product gallery' : 'معرض المنتج'} onKeyDown={e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); move(english ? 1 : -1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); move(english ? -1 : 1) }
    if (e.key === 'Escape') setZoom(false)
  }}>
    <div className="product-stage-top"><span>{english ? 'Product gallery' : 'معرض الجهاز'}</span><span aria-live="polite" dir="ltr">{images.length ? safeIndex + 1 : 0} / {images.length}</span></div>
    <div className="product-stage-canvas" onTouchStart={e => { start.current = e.touches[0].clientX }} onTouchEnd={e => {
      if (start.current === null || zoom) return
      const distance = e.changedTouches[0].clientX - start.current
      if (Math.abs(distance) > 45) move(distance < 0 ? 1 : -1)
      start.current = null
    }}>
      {images[safeIndex] ? <button type="button" className={'product-stage-image' + (zoom ? ' is-zoomed' : '')} onClick={() => setZoom(!zoom)} aria-label={english ? 'Toggle zoom' : 'تكبير أو تصغير الصورة'}>
        <StoreImage key={images[safeIndex]} src={images[safeIndex]} alt={name} priority={safeIndex === 0} sizes="(max-width: 1024px) 92vw, 52vw" />
      </button> : <p>{english ? 'Image unavailable' : 'الصورة غير متاحة'}</p>}
      {images.length > 1 && <><button className="stage-prev" type="button" onClick={() => move(-1)} aria-label={english ? 'Previous image' : 'الصورة السابقة'}>{english ? <ChevronLeft/> : <ChevronRight/>}</button><button className="stage-next" type="button" onClick={() => move(1)} aria-label={english ? 'Next image' : 'الصورة التالية'}>{english ? <ChevronRight/> : <ChevronLeft/>}</button></>}
      {images.length > 0 && <button type="button" className="stage-expand" onClick={() => setZoom(!zoom)} aria-label={english ? 'Toggle zoom' : 'تبديل التكبير'}>{zoom ? <X size={18}/> : <Maximize2 size={18}/>}</button>}
    </div>
    {images.length > 1 && <div className="product-stage-thumbs">{images.map((src, i) => <button type="button" key={src + i} aria-label={(english ? 'Image ' : 'الصورة ') + (i + 1)} aria-pressed={safeIndex === i} onClick={() => { setIndex(i); setZoom(false) }}><StoreImage src={src} alt="" sizes="72px" width={72} height={72} /></button>)}</div>}
  </div>
}
