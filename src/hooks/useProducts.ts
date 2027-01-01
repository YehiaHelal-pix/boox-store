'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Product } from '@/types/database'
import { getStoreProducts } from '@/lib/client-products'

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchProducts = useCallback(async (background = false) => {
    if (!background) {
      setLoading(true)
      setError(null)
    }

    try {
      const nextProducts = await getStoreProducts(background)
      setProducts(nextProducts)
      setError(null)
    } catch (fetchError) {
      const message = fetchError instanceof Error ? fetchError.message : 'تعذر تحميل المنتجات'
      setError(message)
      if (!background) setProducts([])
    } finally {
      if (!background) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let mounted = true
    void getStoreProducts().then((data) => {
      if (!mounted) return
      setProducts(data)
      setError(null)
    }).catch((fetchError: unknown) => {
      if (!mounted) return
      setError(fetchError instanceof Error ? fetchError.message : 'تعذر تحميل المنتجات')
    }).finally(() => {
      if (mounted) setLoading(false)
    })
    return () => { mounted = false }
  }, [])

  // Refresh only when the visitor returns to the tab. A shared 30-second
  // cache prevents the navbar and catalog from issuing duplicate requests.
  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void fetchProducts(true)
    }
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => document.removeEventListener('visibilitychange', refreshWhenVisible)
  }, [fetchProducts])

  return { products, loading, error, refresh: () => fetchProducts(false) }
}
