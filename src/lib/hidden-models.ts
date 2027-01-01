import { query } from './db'
import { hiddenModelKeysFromRows, rememberHiddenModelKeys } from './model-catalog'

// One read for owner-hidden model detection, shared by the proxy,
// model pages, product APIs and the support brain.
//
// The predicate is deliberately NOT `category = 'iphone'`: a real
// iPhone product the owner filed under another category (or none)
// still hides its model when hidden. It matches seeded model rows
// and any product whose name/model names an iPhone in English or
// Arabic, which is every row that can cover a catalog model.
export interface ModelVisibilityRow {
  slug: string
  name: string
  model: string
  is_visible: boolean | null
  is_available: boolean | null
}

export async function fetchModelVisibilityRows(): Promise<ModelVisibilityRow[]> {
  return query<ModelVisibilityRow>(
    `SELECT slug, name, model, is_visible, is_available
       FROM public.products
      WHERE slug LIKE 'model-%'
         OR name ILIKE '%iphone%' OR model ILIKE '%iphone%'
         OR name LIKE '%ايفون%' OR model LIKE '%ايفون%'
         OR name LIKE '%آيفون%' OR model LIKE '%آيفون%'
         OR name LIKE '%أيفون%' OR model LIKE '%أيفون%'`,
  )
}

/** Hidden model keys from a fresh read; also remembered for fallback. */
export async function fetchHiddenModelKeys(): Promise<string[]> {
  const keys = hiddenModelKeysFromRows(await fetchModelVisibilityRows())
  rememberHiddenModelKeys(keys)
  return keys
}
