'use client'

import type { Product } from '@/types/database'

const CACHE_TTL_MS = 30_000
const REQUEST_TIMEOUT_MS = 8_000

let cachedProducts: Product[] | null = null
let cachedAt = 0
let pendingRequest: Promise<Product[]> | null = null

/**
 * Shared product request for the catalog and search.
 * Coalesces simultaneous requests, bounds network waits, and keeps the last
 * good result available during transient API/database failures.
 */
export async function getStoreProducts(force = false): Promise<Product[]> {
  if (!force && cachedProducts && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedProducts
  }

  if (pendingRequest) return pendingRequest

  pendingRequest = (async () => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    try {
      const response = await fetch('/api/products', {
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      })
      const payload: unknown = await response.json().catch(() => null)

      if (!response.ok || !Array.isArray(payload)) {
        const message =
          payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
            ? payload.error
            : 'تعذر تحميل المنتجات'
        throw new Error(message)
      }

      cachedProducts = payload as Product[]
      cachedAt = Date.now()
      return cachedProducts
    } catch (error) {
      if (cachedProducts) return cachedProducts
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new Error('انتهت مهلة تحميل المنتجات. تحقق من الاتصال وحاول مجدداً.')
      }
      throw error instanceof Error ? error : new Error('تعذر تحميل المنتجات')
    } finally {
      window.clearTimeout(timeout)
      pendingRequest = null
    }
  })()

  return pendingRequest
}
