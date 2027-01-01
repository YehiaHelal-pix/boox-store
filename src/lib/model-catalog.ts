import { MODEL_CATALOG, type ModelCatalogEntry } from './model-catalog.generated'
import { canonicalModelKey, modelLabelMatches, searchTextMatches } from './search-text'
import type { Product } from '../types/database'

// Static iPhone model catalog, generated from the photo manifest
// (scripts/generate-model-catalog.cjs, manifest in assets/iphone-extra/).
// It feeds the storefront even when the Neon catalog is empty or
// unreachable, and merges with real DB products without duplicating a
// model the owner already listed.
//
// A catalog entry is a MODEL, not a physical unit: condition, network
// and tax status are null (unknown), it is never featured, and it
// claims no price or stock. It is quote-only («اطلب عرض سعر») and
// cannot be added to the cart. Real DB products for the same model
// always win and suppress the entry; a model the owner hid in the DB
// is never resurrected statically (see excludeModelKeys).

export { MODEL_CATALOG, type ModelCatalogEntry }
export { canonicalModelKey }

// Static entries are models, not newly listed units: an old epoch
// keeps them from ever sorting as "newest" ahead of real products.
const CATALOG_EPOCH = '2020-01-01T00:00:00.000Z'

/** Static entry (no DB row behind it). Seeded DB rows are real rows. */
export function isStaticModelProduct(product: Pick<Product, 'id'>): boolean {
  return product.id.startsWith('model:')
}

/** Static entry OR seeded model row — display treatment (model page). */
export function isModelCatalogProduct(product: Pick<Product, 'slug' | 'id'>): boolean {
  return product.slug.startsWith('model-iphone-') || product.id.startsWith('model:')
}

/**
 * A catalog-like row with no unit facts yet (static entry, or seeded
 * row the owner has not priced/conditioned). Unit filters (condition,
 * colour, storage, battery, price band) must exclude these instead of
 * faking a match — no model ever appears as كسر زيرو.
 */
export function isQuoteOnlyModelRow(
  product: Pick<Product, 'slug' | 'id' | 'condition'>,
): boolean {
  return isStaticModelProduct(product) || (product.slug.startsWith('model-') && product.condition === null)
}

export function modelCatalogSlug(entry: ModelCatalogEntry): string {
  return `model-${entry.slug}`
}

/** Back-compat alias: canonical dedupe key (Arabic/brand/colour aware). */
export function normalizeModelKey(value: string): string {
  return canonicalModelKey(value)
}

function entryImages(entry: ModelCatalogEntry): string[] {
  return entry.colors.flatMap((color) => color.images.map((image) => image.src))
}

export function modelCatalogProduct(entry: ModelCatalogEntry, index = 0): Product {
  const images = entryImages(entry)
  return {
    id: `model:${entry.slug}`,
    slug: modelCatalogSlug(entry),
    name: entry.name,
    name_ar: entry.name,
    description: null,
    short_description: null,
    full_description: null,
    highlights: null,
    price: null,
    original_price: null,
    internal_price: null,
    purchase_price: null,
    discount_percentage: null,
    price_on_inquiry: true,
    price_hidden: false,
    model: entry.name,
    device_model: entry.name,
    brand: 'Apple',
    model_year: null,
    storage: '',
    storage_size: '',
    color: '',
    color_hex: null,
    // Unknown for a model entry — never invented. The UI hides
    // condition/storage for these rows and unit filters exclude them.
    condition: null,
    grade: null,
    battery_health: null,
    battery_cycles: null,
    network: null,
    network_type: null,
    sim_type: null,
    region: null,
    face_id_status: null,
    screen_condition: null,
    body_condition: null,
    processor: null,
    ram: null,
    screen_size: null,
    images,
    image_url: images[0] ?? null,
    in_stock: false,
    stock_quantity: 0,
    is_available: true,
    is_visible: true,
    is_featured: false,
    is_new_arrival: false,
    is_best_seller: false,
    show_on_homepage: false,
    homepage_section: null,
    display_order: index,
    badge_text: null,
    badge_color: null,
    specs: null,
    in_the_box: null,
    meta_title: null,
    meta_description: null,
    internal_notes: null,
    views_count: 0,
    warranty_days: null,
    is_tax_exempt: null,
    tax_value: null,
    category: 'iphone',
    category_id: null,
    category_name_ar: 'آيفون',
    category_record: null,
    created_at: CATALOG_EPOCH,
    updated_at: CATALOG_EPOCH,
  }
}

export interface CatalogFilter {
  category?: string | null
  search?: string
  ids?: string[]
  /** True when the request asks for a concrete unit attribute a model
   *  entry cannot honestly match (condition, storage, colour, battery,
   *  price band, featured-only). */
  unitOnly?: boolean
  /** Model slugs the owner hid in the DB; never resurrect them statically. */
  excludeSlugs?: string[]
  /** Canonical model keys of owner-hidden/unavailable DB products. */
  excludeModelKeys?: string[]
}

function matchesFilter(entry: ModelCatalogEntry, filter: CatalogFilter): boolean {
  if (filter.unitOnly) return false
  if (filter.excludeSlugs?.includes(entry.slug)) return false
  if (filter.excludeModelKeys?.includes(canonicalModelKey(entry.name))) return false
  if (filter.category && filter.category !== 'iphone') return false
  if (filter.ids && filter.ids.length > 0) {
    const slug = modelCatalogSlug(entry)
    if (!filter.ids.includes(slug) && !filter.ids.includes(`model:${entry.slug}`)) return false
  }
  const search = (filter.search ?? '').trim()
  if (search) {
    const haystack = `${entry.name} ${entry.slug.replace(/-/g, ' ')} ايفون`
    if (!searchTextMatches(haystack, search)) return false
  }
  return true
}

/** Canonical keys a DB product covers (model, name and slug labels). */
export function productModelKeys(product: Pick<Product, 'model' | 'name' | 'slug'>): string[] {
  return [
    canonicalModelKey(product.model || ''),
    canonicalModelKey(product.name || ''),
    canonicalModelKey(product.slug.replace(/^model-/, '').replace(/-/g, ' ')),
  ].filter(Boolean)
}

/**
 * Merges real DB products with static model entries. A model that
 * already has any real DB product — "Apple iPhone 13", "ايفون 13",
 * "iPhone 13 - Blue", "iPhone 13 Pro Max 256GB" — is not duplicated,
 * and a model the owner hid (excludeModelKeys) never comes back.
 */
export function mergeModelCatalog(dbProducts: Product[], filter: CatalogFilter = {}): Product[] {
  // A quote-only seeded row is a placeholder: once the owner lists a
  // real product for that model (Apple iPhone 15 / ايفون 16 / ...),
  // the placeholder must not duplicate the model card.
  const visibleDbProducts = dbProducts.filter((product) => {
    // A visible seeded placeholder must not resurrect a model whose
    // real product the owner hid (excludeModelKeys carries that hide).
    if (
      isQuoteOnlyModelRow(product) &&
      filter.excludeModelKeys?.some((key) => productModelKeys(product).includes(key))
    ) {
      return false
    }
    if (!isQuoteOnlyModelRow(product) || isStaticModelProduct(product)) return true
    return !dbProducts.some(
      (other) =>
        other.id !== product.id &&
        !isQuoteOnlyModelRow(other) &&
        (modelLabelMatches(other.model, product.model) || modelLabelMatches(other.name, product.model)),
    )
  })
  const covered = (entry: ModelCatalogEntry) =>
    visibleDbProducts.some((product) =>
      [product.model, product.name, product.slug.replace(/^model-/, '').replace(/-/g, ' ')]
        .some((label) => label && modelLabelMatches(label, entry.name)),
    )
  const additions = MODEL_CATALOG
    .filter((entry) => !covered(entry))
    .filter((entry) => matchesFilter(entry, filter))
    .map((entry, index) => modelCatalogProduct(entry, index))
  return [...visibleDbProducts, ...additions]
}

/**
 * The static list a query string should render BEFORE any fetch, so
 * first paint already respects the query: featured/unit-filtered
 * views start honestly empty (real DB rows may replace them), never
 * 47 models flashing and disappearing after hydration.
 */
export function initialProductsForQuery(queryString = ''): Product[] {
  const params = new URLSearchParams(queryString)
  const unitOnly = Boolean(
    params.get('condition') || params.get('color') || params.get('storage') ||
    params.get('battery_min') || params.get('featured') || params.get('offers') ||
    Number(params.get('min_price') ?? '') > 0 || Number(params.get('max_price') ?? '') > 0,
  )
  return mergeModelCatalog([], {
    category: params.get('category'),
    search: params.get('search') ?? '',
    ids: (params.get('ids') ?? '').split(',').map((item) => item.trim()).filter(Boolean),
    unitOnly,
    excludeModelKeys: knownHiddenModelKeys(),
  })
}

// Last-known owner-hidden model keys, remembered per server instance
// from successful DB reads. When the DB later falls over, the static
// fallback still honours hides it has seen instead of resurrecting
// them. Honest limit: a cold instance with the DB down cannot know
// hides it never read — the fallback then serves the quote-only
// catalog (no prices/stock) and the report documents this.
let lastKnownHiddenKeys: string[] = []

export function rememberHiddenModelKeys(keys: string[]): void {
  lastKnownHiddenKeys = [...new Set(keys)]
}

export function knownHiddenModelKeys(): string[] {
  return [...lastKnownHiddenKeys]
}

export function isKnownHiddenModel(entry: ModelCatalogEntry): boolean {
  return lastKnownHiddenKeys.includes(canonicalModelKey(entry.name))
}

export function findModelCatalogEntry(slugOrName: string): ModelCatalogEntry | null {
  // The showcase short slugs name the same catalog models.
  const canonicalSlug =
    slugOrName === '18-pro'
      ? 'iphone-18-pro'
      : slugOrName === '18-pro-max'
        ? 'iphone-18-pro-max'
        : slugOrName
  const key = canonicalModelKey(canonicalSlug.replace(/^model-/, '').replace(/-/g, ' '))
  return (
    MODEL_CATALOG.find(
      (entry) => canonicalModelKey(entry.slug.replace(/-/g, ' ')) === key || canonicalModelKey(entry.name) === key,
    ) ?? null
  )
}

/**
 * Model keys hidden by the owner with no visible REAL product left
 * for the model. Hiding one real variant while another real variant
 * stays visible does not hide the model page; hiding the last/only
 * real product does — even when the seeded placeholder row for the
 * model is still visible (a placeholder is not a visible sibling).
 * A hidden placeholder with no real product hides the model too.
 */
export function hiddenModelKeysFromRows(
  rows: Array<{ slug: string; name: string; model: string; is_visible: boolean | null; is_available: boolean | null }>,
): string[] {
  const visibleRealKeys = new Set<string>()
  const hiddenKeys = new Set<string>()
  for (const row of rows) {
    const keys = productModelKeys(row)
    const isPlaceholder = row.slug.startsWith('model-')
    if (row.is_visible === true && row.is_available === true) {
      if (!isPlaceholder) keys.forEach((key) => visibleRealKeys.add(key))
    } else {
      keys.forEach((key) => hiddenKeys.add(key))
    }
  }
  return [...hiddenKeys].filter((key) => !visibleRealKeys.has(key))
}
