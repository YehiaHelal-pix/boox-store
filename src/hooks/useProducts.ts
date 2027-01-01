'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Product } from '@/types/database'

const DEFAULT_PAGE_SIZE = 60

function getPageSize(queryString: string): number {
  const requested = Number(new URLSearchParams(queryString).get('limit') ?? DEFAULT_PAGE_SIZE)
  return Number.isInteger(requested) && requested > 0 && requested <= 200 ? requested : DEFAULT_PAGE_SIZE
}

function getPayloadError(payload: unknown): string {
  return payload && typeof payload === 'object' && 'error' in payload &&
    typeof payload.error === 'string'
    ? payload.error
    : 'تعذر تحميل المنتجات حالياً'
}

export function useProducts(queryString = '') {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  const activeRequest = useRef<AbortController | null>(null)
  const moreRequest = useRef<AbortController | null>(null)
  const currentProducts = useRef<Product[]>([])
  const loadingMoreRef = useRef(false)
  const mounted = useRef(true)

  const fetchProducts = useCallback(async (background = false) => {
    // One foreground request owns the page. A new filter aborts both the
    // previous page and any in-flight "load more" request.
    if (background && activeRequest.current) return
    activeRequest.current?.abort()
    moreRequest.current?.abort()
    moreRequest.current = null
    loadingMoreRef.current = false
    setLoadingMore(false)
    setLoadMoreError(null)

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
      currentProducts.current = []
      setProducts([])
      setHasMore(false)
    }

    try {
      const url = queryString ? `/api/products?${queryString}` : '/api/products'
      const response = await fetch(url, {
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
        throw new Error(getPayloadError(payload))
      }

      if (mounted.current && activeRequest.current === controller) {
        const nextProducts = payload as Product[]
        currentProducts.current = nextProducts
        setProducts(nextProducts)
        setHasMore(response.headers.get('X-Has-More') === 'true')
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

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMoreRef.current || activeRequest.current) return

    const controller = new AbortController()
    moreRequest.current = controller
    loadingMoreRef.current = true
    setLoadingMore(true)
    setLoadMoreError(null)

    const params = new URLSearchParams(queryString)
    const pageSize = getPageSize(queryString)
    params.set('limit', String(pageSize))
    params.set('offset', String(currentProducts.current.length))
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 12_000)

    try {
      const response = await fetch(`/api/products?${params.toString()}`, {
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
        throw new Error(getPayloadError(payload))
      }

      if (mounted.current && moreRequest.current === controller) {
        const seen = new Set(currentProducts.current.map((product) => product.id))
        const nextPage = (payload as Product[]).filter((product) => !seen.has(product.id))
        const merged = [...currentProducts.current, ...nextPage]
        currentProducts.current = merged
        setProducts(merged)
        setHasMore(response.headers.get('X-Has-More') === 'true')
      }
    } catch (fetchError) {
      if (!mounted.current || (controller.signal.aborted && !timedOut)) return
      setLoadMoreError(
        timedOut
          ? 'انتهت مهلة تحميل المنتجات. حاول مرة أخرى.'
          : fetchError instanceof Error
            ? fetchError.message
            : 'تعذر تحميل المزيد من المنتجات',
      )
    } finally {
      window.clearTimeout(timeout)
      if (moreRequest.current === controller) {
        moreRequest.current = null
        loadingMoreRef.current = false
        if (mounted.current) setLoadingMore(false)
      }
    }
  }, [hasMore, queryString])

  useEffect(() => {
    mounted.current = true
    void fetchProducts()
    return () => {
      mounted.current = false
      activeRequest.current?.abort()
      moreRequest.current?.abort()
      activeRequest.current = null
      moreRequest.current = null
      loadingMoreRef.current = false
    }
  }, [fetchProducts])

  // Refresh only after a meaningful stale window when a visitor returns.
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

  return { products, loading, error, refresh: fetchProducts, loadMore, loadingMore, hasMore, loadMoreError }
}
