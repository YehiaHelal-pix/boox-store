'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { initialProductsForQuery } from '@/lib/model-catalog'
import type { Product } from '@/types/database'

// Products render instantly from the static model catalog (quote-only,
// every model with its photos) and are then replaced by the merged
// server response, where real DB products win per model. The initial
// state respects the query string: a featured/unit-filtered view
// starts honestly empty instead of flashing all 47 models and then
// disappearing after hydration. No loading screen; a failed request
// simply keeps the initial list.
export function useProducts(queryString = '', serverInitial?: Product[]) {
  const [products, setProducts] = useState<Product[]>(
    () => serverInitial ?? initialProductsForQuery(queryString),
  )
  const firstQuery = useRef(queryString)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchProducts = useCallback(async (background = false) => {
    if (!background) setError(null)
    try {
      const response = await fetch(`/api/products${queryString ? `?${queryString}` : ''}`, {
        cache: 'no-store',
      })
      const payload = (await response.json()) as Product[] | { error?: string }
      if (!response.ok || !Array.isArray(payload)) return
      setProducts(payload)
    } catch {
      // Keep the static catalog on screen; never blank the shop.
    } finally {
      setLoading(false)
    }
  }, [queryString])

  useEffect(() => {
    // Query changed: reset to that query's honest initial list first,
    // so a stale unfiltered list never flashes under a filtered view.
    // The first mount keeps the server-rendered initial list (no
    // flash of empty, then featured products popping in).
    if (firstQuery.current !== queryString) {
      firstQuery.current = queryString
      setProducts(initialProductsForQuery(queryString))
    }
    void fetchProducts()
  }, [fetchProducts, queryString])

  // Product visibility, stock and pricing are controlled by the owner
  // dashboard. Re-read the API so open catalogs reflect edits — at
  // most once a minute per visible tab (the catalog payload is the
  // whole merged list; 15s polling from every open tab does not
  // scale), plus immediately when the tab becomes visible again.
  // Freshness: edits appear within ~60s on an open visible tab, and
  // instantly on tab return / navigation.
  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void fetchProducts(true)
    }
    const timer = window.setInterval(refreshWhenVisible, 60_000)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [fetchProducts])

  return { products, loading, error, refresh: fetchProducts }
}
