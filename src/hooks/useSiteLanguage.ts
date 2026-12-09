'use client'

import { useEffect, useState } from 'react'

export type SiteLanguage = 'ar' | 'en'

export function useSiteLanguage(): SiteLanguage {
  const [language, setLanguage] = useState<SiteLanguage>('ar')
  useEffect(() => {
    const sync = (event?: Event) => {
      const requested = event instanceof CustomEvent ? event.detail : window.localStorage.getItem('boox-language')
      setLanguage(requested === 'en' ? 'en' : 'ar')
    }
    sync()
    window.addEventListener('boox-language-change', sync)
    return () => window.removeEventListener('boox-language-change', sync)
  }, [])
  return language
}
