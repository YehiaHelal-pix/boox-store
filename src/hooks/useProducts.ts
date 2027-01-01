'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Product } from '@/types/database'

export function useProducts(queryString = '') {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const activeRequest = useRef<AbortController | null>(null)
  const mounted = useRef(true)

  const fetchProducts = useCallback(async (background = false) => {
    // Do not start overlapping background refreshes. A foreground retry
    // replaces the previous request so the newest request owns the state.
    if (background && activeRequest.current) return
    activeRequest.current?.abort()

    const controller = new AbortController()
    activeRequest.current = controller
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 12_000)

    if (!background) {
      setLoading(true)
      setError(null)
    }

    try {
      const response = await fetch(\`/api/products\${queryString ? \`?\${queryString}\` : ''}\`, {
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      })

      let payload: unknown
      try {
        payload = await response.json()
      } catch {
        throw new Error('وصل رد غير صالح من الخادم')
      }

      if (!response.ok || !Array.isArray(payload)) {
        const message =
          payload && typeof payload === 'object' && 'error' in payload &&
          typeof payload.error === 'string'
            ? payload.error
            : 'تعذر تحميل المنتجات حالياً'
        throw new Error(message)
      }

      if (mounted.current && activeRequest.current === controller) {
        setProducts(payload as Product[])
        setError(null)
      }
    } catch (fetchError) {
      if (!mounted.current || (controller.signal.aborted && !timedOut)) return
      if (!background && activeRequest.current === controller) {
        setError(
          timedOut
            ? 'استغرق تحميل المنتجات وقتاً أطول من المعتاد. تحقق من اتصالك ثم أعد المحاولة.'
            : fetchError instanceof Error
              ? fetchError.message
              : 'تعذر الاتصال بالمتجر. أعد المحاولة.',
        )
      }
    } finally {
      window.clearTimeout(timeout)
      if (activeRequest.current === controller) {
        activeRequest.current = null
        if (mounted.current && !background) setLoading(false)
      }
    }
  }, [queryString])

  useEffect(() => {
    mounted.current = true
    void fetchProducts()
    return () => {
      mounted.current = false
      activeRequest.current?.abort()
      activeRequest.current = null
    }
  }, [fetchProducts])

  // Refresh only when the visitor returns to the tab, with a 60-second
  // freshness window. Avoid the old 15-second polling loop on mobile.
  useEffect(() => {
    let lastRefresh = Date.now()
    const refreshIfStale = () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastRefresh < 60_000) return
      lastRefresh = Date.now()
      void fetchProducts(true)
    }
    document.addEventListener('visibilitychange', refreshIfStale)
    window.addEventListener('focus', refreshIfStale)
    return () => {
      document.removeEventListener('visibilitychange', refreshIfStale)
      window.removeEventListener('focus', refreshIfStale)
    }
  }, [fetchProducts])

  return { products, loading, error, refresh: fetchProducts }
}
