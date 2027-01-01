'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const surfaces = [
  '.boox-service-tile', '.boox-product-card', '.product-card',
  '.boox-maintenance-step', '.service-scene', '.boox-product-info',
  '.boox-product-gallery', '.boox-maintenance-form', '.social-media-card',
  '.contact-link-card', '.boox-catalog-heading', '.catalog-hero-content',
]

export default function ScrollObserver() {
  const pathname = usePathname()
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const observed = new Set<Element>()
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('boox-motion-visible')
          observer.unobserve(entry.target)
        }
      }
    }, { threshold: 0.08 })
    const register = () => {
      if (preference.matches) return
      document.querySelectorAll(surfaces.join(',')).forEach((element) => {
        if (observed.has(element)) return
        observed.add(element)
        const rect = element.getBoundingClientRect()
        // Keep content already on screen visible during hydration.
        if (rect.top < window.innerHeight) return
        element.classList.add('boox-motion-pending')
        observer.observe(element)
      })
    }
    register()
    let frame = 0
    const mutations = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; register() })
    })
    mutations.observe(document.querySelector('main') ?? document.body, { childList: true, subtree: true })
    const reset = () => {
      if (preference.matches) observed.forEach((element) => {
        element.classList.remove('boox-motion-pending', 'boox-motion-visible')
        observer.unobserve(element)
      })
    }
    preference.addEventListener('change', reset)
    return () => {
      mutations.disconnect()
      observer.disconnect()
      cancelAnimationFrame(frame)
      preference.removeEventListener('change', reset)
      observed.forEach((element) => element.classList.remove('boox-motion-pending', 'boox-motion-visible'))
    }
  }, [pathname])
  return null
}
