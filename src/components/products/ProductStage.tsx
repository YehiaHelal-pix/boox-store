'use client'
import { useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react'

export default function ProductStage({ images, name, english }: { images: string[]; name: string; english: boolean }) {
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const [point, setPoint] = useState({ x: 50, y: 50 })
  const move = (delta: number) => { setZoom(false); setIndex(i => (i + delta + images.length) % images.length) }
  return <div className="product-stage">
    <div className="product-stage-top"><span>BOOX / PRODUCT STUDIO</span><span>{String(index + 1).padStart(2,'0')} / {String(images.length || 1).padStart(2,'0')}</span></div>
    <div className="product-stage-canvas" onMouseMove={e => { const r=e.currentTarget.getBoundingClientRect(); setPoint({x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100}) }}>
      <div className="product-stage-light" aria-hidden="true" /><div className="studio-orbit" aria-hidden="true"/><div className="studio-floor" aria-hidden="true"/>
      {images[index] ? <button type="button" className={'product-stage-image'+(zoom?' is-zoomed':'')} onClick={()=>setZoom(!zoom)} aria-label={english ? 'Toggle image zoom' : 'تكبير أو تصغير الصورة'}>
        <img key={images[index]} src={images[index]} alt={name} draggable={false} style={{transformOrigin:point.x+'% '+point.y+'%', ...({ "--tilt-x": (point.x-50)/7+"deg", "--tilt-y": (50-point.y)/7+"deg" } as React.CSSProperties)}} />
      </button> : <p>{english ? 'Image unavailable' : 'الصورة غير متاحة'}</p>}
      {images.length > 1 && <><button className="stage-prev" type="button" onClick={()=>move(-1)} aria-label={english?'Previous image':'الصورة السابقة'}><ChevronRight size={20}/></button><button className="stage-next" type="button" onClick={()=>move(1)} aria-label={english?'Next image':'الصورة التالية'}><ChevronLeft size={20}/></button></>}
      {images.length > 0 && <button type="button" className="stage-expand" onClick={()=>setZoom(!zoom)} aria-label={english?'Toggle zoom':'تبديل التكبير'}>{zoom?<X size={18}/>:<Maximize2 size={18}/>}</button>}
    </div>
    {images.length > 1 && <div className="product-stage-thumbs">{images.map((src,i)=><button type="button" key={src+i} aria-label={(english?'Image ':'الصورة ')+(i+1)} aria-pressed={index===i} onClick={()=>{setIndex(i);setZoom(false)}}><img src={src} alt="" /></button>)}</div>}
  </div>
}
