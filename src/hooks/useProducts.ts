'use client'
import { useCallback, useEffect, useState } from 'react'
import type { Product } from '@/types/database'

export function useProducts(queryString = '') {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchProducts = useCallback(async (background = false) => {
    if (!background) {
      setLoading(true)
      setError(null)
    }

    try {
      const response = await fetch(`/api/products${queryString ? `?${queryString}` : ''}`, {
        cache: 'no-store',
      })

      const payload = (await response.json()) as Product[] | { error?: string }

      if (!response.ok || !Array.isArray(payload)) {
        if (!background) {
          setProducts([])
          setError(!Array.isArray(payload) ? payload.error ?? 'تعذر تحميل المنتجات' : 'تعذر تحميل المنتجات')
        }
        return
      }

      setProducts(payload)
    } catch (fetchError) {
      const message = fetchError instanceof Error ? fetchError.message : 'تعذر تحميل المنتجات'
      if (!background) {
        setProducts([])
        setError(message)
      }
    } finally {
      if (!background) setLoading(false)
    }
  }, [queryString])

  useEffect(() => {
    void fetchProducts()
  }, [fetchProducts])

  // Product visibility, stock and pricing are controlled by the separate
  // admin dashboard. Re-read the existing API so open catalogs reflect edits.
  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void fetchProducts(true)
    }
    const timer = window.setInterval(refreshWhenVisible, 15_000)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [fetchProducts])

  return { products, loading, error, refresh: fetchProducts }
}
