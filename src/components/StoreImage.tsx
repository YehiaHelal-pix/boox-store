'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import manifest from '@/lib/optimized-images.json'

type Props = { src: string; alt: string; className?: string; sizes?: string; priority?: boolean; width?: number; height?: number }

// Progressive storefront image: native lazy loading (the hero opts into
// eager/high priority), responsive variants when an optimized set exists,
// fixed width/height so layout never shifts, and a soft fade/slide-in as
// the customer scrolls to it. No spinner, skeleton or loading screen —
// below-fold images simply appear gradually when reached. Images already
// in view (or with reduced motion) are never hidden.
// Decide the waiting state before paint on the client so a below-fold
// image never flashes visible then disappears after mount.
const useBeforePaint = typeof window !== 'undefined' ? useLayoutEffect : useEffect

export default function StoreImage({ src, alt, className, sizes = '(max-width: 700px) 90vw, 50vw', priority = false, width = 800, height = 800 }: Props) {
  const ref = useRef<HTMLImageElement>(null)
  const variants = (manifest as Record<string, { width: number; src: string }[]>)[src]
  const fallback = variants?.find(item => item.width >= 720) ?? variants?.[variants.length - 1]

  useBeforePaint(() => {
    const img = ref.current
    if (!img || priority) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = img.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.92) return
    img.classList.add('boox-progressive-waiting')
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          img.classList.remove('boox-progressive-waiting')
          img.classList.add('boox-progressive-visible')
          observer.disconnect()
        }
      }
    }, { rootMargin: '120px 0px', threshold: 0.08 })
    observer.observe(img)
    return () => observer.disconnect()
  }, [priority, src])

  return <img ref={ref} src={fallback?.src ?? src} srcSet={variants?.map(item => item.src + ' ' + item.width + 'w').join(', ')}
    sizes={sizes} alt={alt} className={`boox-progressive-img${className ? ` ${className}` : ''}`} width={width} height={height}
    loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" draggable={false} />
}
