import { query } from './db'
import { fetchModelVisibilityRows } from './hidden-models'
import {
  canonicalModelKey,
  hiddenModelKeysFromRows,
  mergeModelCatalog,
  rememberHiddenModelKeys,
} from './model-catalog'
import { normalizeProductRow } from './products'
import { getCategoryMap } from './supabase/queries'
import type { Product, ProductRow } from '../types/database'

// Server-rendered initial catalog: when the DB is reachable at render
// time, first paint already honours owner hides/prices instead of
// flashing the static catalog and correcting after the client fetch.
// When the DB is unreachable this returns undefined and the client
// falls back to the static quote-only catalog — the documented cold
// limit (a cold instance with the DB down cannot know hides it never
// read; no price/stock is ever claimed by that fallback).
export async function serverInitialCatalog(): Promise<Product[] | undefined> {
  try {
    const [rows, visibilityRows, categoryMap] = await Promise.all([
      query<ProductRow>(
        `SELECT * FROM public.products
          WHERE is_visible = true AND is_available = true
          ORDER BY created_at DESC`,
      ),
      fetchModelVisibilityRows(),
      getCategoryMap().catch(() => new Map()),
    ])
    const hiddenKeys = hiddenModelKeysFromRows(visibilityRows)
    rememberHiddenModelKeys(hiddenKeys)
    const products = rows.map((row) => normalizeProductRow(row, categoryMap))
    return mergeModelCatalog(products, { excludeModelKeys: hiddenKeys })
  } catch {
    return undefined
  }
}

/** Is the 18 Pro hero model owner-hidden? Unknown (DB down) = show. */
export async function heroModelVisible(): Promise<boolean> {
  try {
    const hiddenKeys = hiddenModelKeysFromRows(await fetchModelVisibilityRows())
    rememberHiddenModelKeys(hiddenKeys)
    return !hiddenKeys.includes(canonicalModelKey('iPhone 18 Pro'))
  } catch {
    return true
  }
}
