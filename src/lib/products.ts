import type {
  Category,
  DashboardStats,
  Order,
  OrderRow,
  Product,
  ProductCondition,
  ProductRow,
  ProductWriteInput,
} from '../types/database'
import { normalizeSearchText, searchTextMatches } from './search-text'

export const CATEGORY_LABELS: Record<string, string> = {
  iphone: 'آيفون',
  ipad: 'آيباد',
  macbook: 'ماك بوك',
  accessories: 'إكسسوارات',
  repairs: 'صيانة',
  other: 'أخرى',
}

export const CONDITION_LABELS: Record<ProductCondition, string> = {
  new: 'جديد',
  like_new: 'كسر الزيرو',
  good: 'مستعمل',
  fair: 'مستعمل (حالة مقبولة)',
}

export const STORAGE_OPTIONS = ['64GB', '128GB', '256GB', '512GB', '1TB'] as const
export const GRADE_OPTIONS = ['A+', 'A', 'B+', 'B', 'C+', 'C'] as const

/** Route official iPhone 18 Pro variants through the shared model/color page. */
export function getStoreProductHref(product: Pick<Product, 'slug' | 'id' | 'name' | 'model'>): string {
  // Static/seeded model-catalog entries open their model page (all photos
  // and colours, quote-only) instead of a single-unit product page.
  // One canonical page per model: the 18 Pro showcase lives at
  // /iphone/18-pro(-max); every other model at /iphone/iphone-<...>.
  if (product.slug === 'model-iphone-18-pro') return '/iphone/18-pro'
  if (product.slug === 'model-iphone-18-pro-max') return '/iphone/18-pro-max'
  if (product.slug.startsWith('model-iphone-')) return `/iphone/${product.slug.slice('model-'.length)}`
  const productLabel = `${product.name} ${product.model}`
  if (/iphone\s*18\s*pro\s*max/i.test(productLabel)) return '/iphone/18-pro-max'
  if (/iphone\s*18\s*pro/i.test(productLabel)) return '/iphone/18-pro'
  return `/products/${product.slug || product.id}`
}

export const COLOR_OPTIONS = [
  'أسود',
  'أبيض',
  'فضي',
  'ذهبي',
  'جرافيت',
  'أزرق',
  'أخضر',
  'بنفسجي',
  'وردي',
  'أحمر',
] as const

// Columns a write payload may set on a product. The raw request body is
// never used as SQL directly — inserts/updates allowlist through this.
export const PRODUCT_WRITE_COLUMNS = [
  'name',
  'slug',
  'description',
  'price',
  'original_price',
  'discount_percentage',
  'model',
  'storage',
  'storage_size',
  'color',
  'color_hex',
  'condition',
  'battery_health',
  'network',
  'images',
  'in_stock',
  'stock_quantity',
  'is_featured',
  'is_visible',
  'warranty_days',
  'views_count',
  'is_tax_exempt',
  'tax_value',
  'category',
  'category_id',
  'price_on_inquiry',
  'price_hidden',
  'grade',
  'is_available',
  'updated_at',
  'created_at',
] as const

export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[-\s]+/g, '-')

  return slug || `product-${Date.now()}`
}

export function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function toBoolean(value: boolean | null | undefined, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback
}

export function normalizeImages(images: string[] | null | undefined): string[] {
  if (!Array.isArray(images)) return []
  return images.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}

export function normalizeCondition(value: string | null | undefined): ProductCondition | null {
  if (value === 'new' || value === 'like_new' || value === 'good' || value === 'fair') {
    return value
  }
  if (value === 'excellent') return 'like_new'
  // Unknown / unset stays unknown. Inventing 'good' here made every
  // model-catalog entry a used unit and silently hid owner prices.
  return null
}

/**
 * The one price-visibility rule (shownPrice): a price is public only
 * for a NEW device with a real entered price that the owner did not
 * hide or mark on-inquiry. Used / كسر زيرو, hidden and inquiry prices
 * are quote-only — and their numbers must not leave the server at all
 * for non-owners (see normalizeProductRow).
 */
export function shownPrice(product: {
  condition?: string | null
  price?: number | string | null
  price_on_inquiry?: boolean | null
  price_hidden?: boolean | null
}): number | null {
  if (product.condition !== 'new') return null
  if (product.price_on_inquiry || product.price_hidden) return null
  const price = toNumber(product.price)
  return price !== null && price > 0 ? price : null
}

export function normalizeProductRow(
  row: ProductRow,
  categoryMap?: Map<string, Category>,
  options?: { isAdmin?: boolean },
): Product {
  const images = normalizeImages(row.images)
  const categoryKey = row.category ?? 'other'
  const categoryRecord = row.category_id ? categoryMap?.get(row.category_id) ?? categoryMap?.get(categoryKey) ?? null : categoryMap?.get(categoryKey) ?? null
  // Security: cost fields are admin-only. Public callers (storefront API,
  // SimilarProducts) must never receive purchase/internal prices or notes.
  const isAdmin = options?.isAdmin === true
  // Security (H1): a price the storefront would not show (hidden,
  // on-inquiry, or non-new) is zeroed for non-owners in the payload
  // itself — JSON, HTML and support answers can never leak the number.
  // The owner (isAdmin) always sees the entered values.
  const priceIsPublic = shownPrice(row) !== null

  return {
    ...row,
    internal_price: isAdmin ? toNumber(row.internal_price) : null,
    purchase_price: isAdmin ? toNumber(row.purchase_price) : null,
    internal_notes: isAdmin ? (row.internal_notes ?? null) : null,
    price: isAdmin || priceIsPublic ? toNumber(row.price) : null,
    original_price: isAdmin || priceIsPublic ? toNumber(row.original_price) : null,
    discount_percentage: isAdmin || priceIsPublic ? toNumber(row.discount_percentage) : null,
    tax_value: toNumber(row.tax_value),
    images,
    image_url: images[0] ?? null,
    device_model: row.model,
    model: row.model,
    storage_size: row.storage_size ?? row.storage,
    storage: row.storage_size ?? row.storage,
    category: categoryKey,
    price_on_inquiry: toBoolean(row.price_on_inquiry, false),
    category_name_ar: categoryRecord?.name_ar ?? CATEGORY_LABELS[categoryKey] ?? null,
    category_record: categoryRecord,
    condition: normalizeCondition(row.condition),
    battery_health: row.battery_health ?? null,
    network: row.network ?? null,
    in_stock: toBoolean(row.in_stock, true),
    stock_quantity: row.stock_quantity ?? (toBoolean(row.in_stock, true) ? 1 : 0),
    is_featured: toBoolean(row.is_featured, false),
    is_visible: toBoolean(row.is_visible, true),
    is_available: toBoolean(row.is_available, true),
    is_tax_exempt: typeof row.is_tax_exempt === 'boolean' ? row.is_tax_exempt : null,
  }
}

export function normalizeOrderRow(row: OrderRow & { products?: Pick<ProductRow, 'name' | 'slug'> | null }): Order {
  return {
    ...row,
    quantity: row.quantity ?? 1,
    total_price: toNumber(row.total_price),
    product_name: row.products?.name ?? null,
    product_slug: row.products?.slug ?? null,
  }
}

/**
 * THE product write contract (one place, every route):
 *
 *  - CREATE (buildProductWritePayload): only values the owner entered.
 *    Unknown stays unknown — warranty, grade, tax status and network
 *    are null, stock quantity is what was entered (never forced to 1).
 *  - UPDATE (mergeProductUpdate): a partial update. A field that is
 *    absent (undefined) is UNTOUCHED and keeps its stored value —
 *    visibility, availability, stock, views, warranty, grade, tax,
 *    network, everything. An explicit null clears a nullable field
 *    (grade/tax/condition/warranty/network/...). Nothing is invented
 *    on a first edit of a seeded model row.
 *  - applyOwnerPricing may only clear the stale quote-only flags when
 *    a new non-hidden price is entered on a row the owner has not
 *    hidden. It NEVER touches is_visible / is_available / in_stock:
 *    an explicit owner hide is never overridden by a price edit.
 */
export function buildProductWritePayload(input: ProductWriteInput, categories: Category[]): Partial<ProductRow> {
  const images = normalizeImages(input.images)
  const categoryRecord =
    categories.find((item) => item.slug === input.category?.trim()) ??
    categories.find((item) => item.id === input.category_id)
  const categorySlug = input.category?.trim() || categoryRecord?.slug || 'other'
  const priceOnInquiry = toBoolean(input.price_on_inquiry, false)

  return {
    name: input.name.trim(),
    slug: slugify(input.name),
    description: input.description?.trim() || null,
    price: priceOnInquiry ? toNumber(input.price) : toNumber(input.price),
    original_price: toNumber(input.original_price),
    discount_percentage: toNumber(input.discount_percentage),
    model: input.model?.trim() || '',
    storage: input.storage_size?.trim() || '',
    storage_size: input.storage_size?.trim() || null,
    color: input.color?.trim() || '',
    color_hex: null,
    condition: normalizeCondition(input.condition),
    battery_health: input.battery_health ?? null,
    network: input.network ?? null,
    images,
    in_stock: toBoolean(input.in_stock, true),
    stock_quantity: input.stock_quantity ?? 0,
    is_featured: toBoolean(input.is_featured, false),
    is_visible: toBoolean(input.is_visible, true),
    warranty_days: input.warranty_days ?? null,
    views_count: 0,
    is_tax_exempt: typeof input.is_tax_exempt === 'boolean' ? input.is_tax_exempt : null,
    tax_value: toNumber(input.tax_value),
    category: categorySlug,
    category_id: input.category_id ?? categoryRecord?.id ?? null,
    price_on_inquiry: priceOnInquiry,
    price_hidden: toBoolean(input.price_hidden, false),
    grade: input.grade?.trim() || null,
    is_available: toBoolean(input.is_available, true),
    updated_at: new Date().toISOString(),
  }
}

/**
 * Partial update merge: start from the stored row, overlay only the
 * fields the input actually carries (not undefined). views_count is
 * never written by an update; stock_quantity/warranty/grade/tax/
 * network change only when the owner sends them.
 */
export function mergeProductUpdate(
  existing: ProductRow,
  input: Partial<ProductWriteInput>,
  categories: Category[],
): Partial<ProductRow> {
  const has = (key: keyof ProductWriteInput) => input[key] !== undefined
  const categorySlug = has('category') && input.category?.trim() ? input.category.trim() : existing.category ?? 'other'
  const categoryRecord =
    categories.find((item) => item.slug === categorySlug) ??
    categories.find((item) => item.id === (input.category_id ?? existing.category_id))

  const payload: Partial<ProductRow> = {
    name: has('name') && input.name?.trim() ? input.name.trim() : existing.name,
    slug: existing.slug,
    description: has('description') ? input.description?.trim() || null : existing.description,
    price: has('price') ? toNumber(input.price) : toNumber(existing.price),
    original_price: has('original_price') ? toNumber(input.original_price) : toNumber(existing.original_price),
    discount_percentage: has('discount_percentage')
      ? toNumber(input.discount_percentage)
      : toNumber(existing.discount_percentage),
    model: has('model') && input.model != null ? input.model.trim() : existing.model,
    storage_size: has('storage_size')
      ? input.storage_size?.trim() || null
      : existing.storage_size ?? existing.storage ?? null,
    color: has('color') && input.color != null ? input.color.trim() : existing.color,
    color_hex: existing.color_hex,
    condition: has('condition') ? normalizeCondition(input.condition) : normalizeCondition(existing.condition),
    battery_health: has('battery_health') ? input.battery_health ?? null : existing.battery_health,
    network: has('network') ? input.network ?? null : existing.network,
    images: has('images') ? normalizeImages(input.images) : normalizeImages(existing.images),
    in_stock: has('in_stock') ? toBoolean(input.in_stock, existing.in_stock ?? false) : existing.in_stock,
    stock_quantity: has('stock_quantity') ? input.stock_quantity ?? 0 : existing.stock_quantity,
    is_featured: has('is_featured') ? toBoolean(input.is_featured, false) : existing.is_featured,
    is_visible: has('is_visible') ? toBoolean(input.is_visible, existing.is_visible ?? true) : existing.is_visible,
    warranty_days: has('warranty_days') ? input.warranty_days ?? null : existing.warranty_days,
    is_tax_exempt: has('is_tax_exempt')
      ? typeof input.is_tax_exempt === 'boolean'
        ? input.is_tax_exempt
        : null
      : existing.is_tax_exempt,
    tax_value: has('tax_value') ? toNumber(input.tax_value) : toNumber(existing.tax_value),
    category: categorySlug,
    category_id: has('category_id')
      ? input.category_id ?? categoryRecord?.id ?? null
      : has('category')
        ? categoryRecord?.id ?? existing.category_id
        : existing.category_id,
    price_on_inquiry: has('price_on_inquiry')
      ? toBoolean(input.price_on_inquiry, false)
      : existing.price_on_inquiry,
    price_hidden: has('price_hidden') ? toBoolean(input.price_hidden, false) : existing.price_hidden,
    grade: has('grade') ? input.grade?.trim() || null : existing.grade,
    is_available: has('is_available')
      ? toBoolean(input.is_available, existing.is_available ?? true)
      : existing.is_available,
    updated_at: new Date().toISOString(),
  }
  payload.storage = payload.storage_size ?? ''
  return payload
}

export function getConditionLabel(condition: ProductCondition | null | undefined): string {
  return condition ? CONDITION_LABELS[condition] : 'غير محددة'
}

/**
 * Owner pricing: entering a NEW non-hidden price on a row the owner
 * has NOT hidden clears the stale seeded quote-only flags so the
 * price can show (price_on_inquiry off; a condition-less seeded row
 * becomes 'new' unless the owner explicitly picked كسر زيرو/used,
 * which keeps the quote rule).
 *
 * Hard rule: this NEVER publishes a hidden row. is_visible,
 * is_available and in_stock are the owner's explicit switches and a
 * price edit does not touch them — a hidden/unavailable row (seeded,
 * condition-null, or real) stays exactly as hidden after a price
 * edit, and the owner unhides it with the visibility switch itself.
 */
export function applyOwnerPricing<T extends Partial<ProductWriteInput>>(
  existing: {
    slug: string
    condition: string | null
    price: number | string | null
    is_visible?: boolean | null
    is_available?: boolean | null
  },
  input: T,
): T {
  const entered = toNumber(input.price)
  const stored = toNumber(existing.price)
  const isNewPrice = entered !== null && entered > 0 && entered !== stored
  if (!isNewPrice || input.price_hidden === true) return input
  const explicitlyHidden =
    existing.is_visible === false ||
    existing.is_available === false ||
    input.is_visible === false ||
    input.is_available === false
  if (explicitlyHidden) return input
  const seededModel = existing.slug.startsWith('model-') || existing.condition === null
  return {
    ...input,
    price_on_inquiry: false,
    condition:
      seededModel && normalizeCondition(input.condition ?? existing.condition) === null
        ? 'new'
        : input.condition,
  }
}

export function parseSearchValue(value: string | null): string {
  return normalizeSearchText(value ?? '')
}

export function matchesSearch(product: Product, search: string): boolean {
  if (!search) return true

  const haystack = [
    product.name,
    product.device_model,
    product.model,
    product.slug.replace(/-/g, ' '),
    product.description ?? '',
    product.color,
    product.storage_size,
    product.category_name_ar ?? '',
  ].join(' ')

  return searchTextMatches(haystack, search)
}

export function normalizeDashboardStats(payload: Record<string, unknown>): DashboardStats {
  return {
    active_products: Number(payload.active_products ?? 0),
    total_products: Number(payload.total_products ?? 0),
    pending_orders: Number(payload.pending_orders ?? 0),
    total_orders: Number(payload.total_orders ?? 0),
    completed_orders: Number(payload.completed_orders ?? 0),
  }
}

export function normalizePhone(phone: string): string {
  let digits = phone.replace(/\D/g, '')

  // Store Egyptian numbers in local format so +20/20 and 0-prefixed
  // submissions identify the same customer across order flows.
  if (digits.startsWith('0020')) {
    digits = digits.slice(4)
  } else if (digits.startsWith('20')) {
    digits = digits.slice(2)
  }

  if (digits.length === 10 && digits.startsWith('1')) {
    digits = `0${digits}`
  }

  return digits
}

export function isValidPhone(phone: string): boolean {
  const digits = normalizePhone(phone).replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 15
}

export function getWhatsAppNumber(): string {
  return process.env.NEXT_PUBLIC_WHATSAPP || '201113614021'
}

export function buildWhatsAppUrl(product: Partial<Product> & Pick<Product, 'name'>): string {
  const phone = process.env.NEXT_PUBLIC_WHATSAPP || '201113614021'
  const lines = [
    '🍎 *استفسار من Boox Store*',
    '',
    `📱 *المنتج:* ${product.name}`,
  ]

  if (product.model) {
    lines.push(`📋 *الموديل:* ${product.model}`)
  }
  
  const storage = product.storage_size || (product as any).storage
  if (storage) {
    lines.push(`💾 *المساحة:* ${storage}`)
  }
  
  if (product.color) {
    lines.push(`🎨 *اللون:* ${product.color}`)
  }
  
  if (product.condition) {
    const condLabel = CONDITION_LABELS[product.condition as ProductCondition] || product.condition
    lines.push(`✅ *الحالة:* ${condLabel}`)
  }
  
  if (typeof product.battery_health === 'number' && product.battery_health > 0) {
    lines.push(`🔋 *البطارية:* ${product.battery_health}%`)
  }
  
  if (product.category_name_ar) {
    lines.push(`📁 *الفئة:* ${product.category_name_ar}`)
  }

  const publicPrice = shownPrice(product)
  if (publicPrice !== null) {
    lines.push(`💰 *السعر:* ${publicPrice.toLocaleString('ar-EG')} جنيه`)
  } else {
    lines.push('💰 *السعر:* للاستفسار')
  }

  const imageUrl = product.image_url || (product.images && product.images[0])
  if (imageUrl) {
    lines.push(`🖼️ *صورة المنتج:* ${imageUrl}`)
  }

  lines.push('', '💬 أريد الاستفسار عن هذا المنتج وتفاصيل الحجز والضمان.')
  
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`
}
