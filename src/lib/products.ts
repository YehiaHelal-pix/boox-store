import { parseOrderNotes } from '@/lib/order-notes'
import type {
  Category,
  OrderItemSnapshot,
  DashboardStats,
  Order,
  OrderRow,
  Product,
  ProductCondition,
  ProductNetwork,
  ProductRow,
  ProductWriteInput,
} from '@/types/database'

export const CATEGORY_LABELS: Record<string, string> = {
  iphone: 'آيفون',
  ipad: 'آيباد',
  macbook: 'ماك بوك',
  accessories: 'إكسسوارات',
  repairs: 'صيانة',
  other: 'أخرى',
}

export const CONDITION_LABELS: Record<ProductCondition, string> = {
  new: 'جديد (مغلف)',
  like_new: 'كسر الزيرو',
  good: 'مستعمل',
  fair: 'مستعمل (حالة مقبولة)',
}

export const STORAGE_OPTIONS = ['64GB', '128GB', '256GB', '512GB', '1TB'] as const
export const GRADE_OPTIONS = ['A+', 'A', 'B+', 'B', 'C+', 'C'] as const

/** Route official iPhone 18 Pro variants through the shared model/color page. */
export function getStoreProductHref(product: Pick<Product, 'slug' | 'id' | 'name' | 'model'>): string {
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
export const DEFAULT_NETWORK: ProductNetwork = 'unlocked'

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

export function normalizeCondition(value: string | null | undefined): ProductCondition {
  if (value === 'new' || value === 'like_new' || value === 'good' || value === 'fair') {
    return value
  }

  if (value === 'excellent') {
    return 'like_new'
  }

  return 'good'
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

  return {
    ...row,
    internal_price: isAdmin ? toNumber(row.internal_price) : null,
    purchase_price: isAdmin ? toNumber(row.purchase_price) : null,
    internal_notes: isAdmin ? (row.internal_notes ?? null) : null,
    price: toNumber(row.price),
    original_price: toNumber(row.original_price),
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
    network: row.network ?? DEFAULT_NETWORK,
    in_stock: toBoolean(row.in_stock, true),
    stock_quantity: row.stock_quantity ?? (toBoolean(row.in_stock, true) ? 1 : 0),
    is_featured: toBoolean(row.is_featured, false),
    is_visible: toBoolean(row.is_visible, true),
    is_available: toBoolean(row.is_available, true),
    is_tax_exempt: toBoolean(row.is_tax_exempt, true),
  }
}

export function normalizeOrderRow(row: OrderRow & {
  products?: Pick<ProductRow, 'name' | 'slug'> | null
  order_items?: Array<{
    product_id: string | null
    product_name: string
    quantity: number
    unit_price_cents: number | string
    line_total_cents: number | string
  }> | null
}): Order {
  const parsedNotes = parseOrderNotes(row.notes)
  const metadata = parsedNotes.metadata
  const relationalItems = row.order_items?.map((item) => ({
    product_id: item.product_id ?? '',
    product_name: item.product_name,
    quantity: Number(item.quantity),
    unit_price: Number(item.unit_price_cents) / 100,
    line_total: Number(item.line_total_cents) / 100,
  })) ?? []
  const items: OrderItemSnapshot[] | null = relationalItems.length > 0
    ? relationalItems
    : metadata?.items ?? null
  const subtotalCents = row.subtotal_cents === null || row.subtotal_cents === undefined
    ? metadata?.subtotal_cents ?? null
    : Number(row.subtotal_cents)
  const discountCents = row.discount_cents === null || row.discount_cents === undefined
    ? metadata?.discount_cents ?? 0
    : Number(row.discount_cents)
  const productName = row.products?.name
    ?? (items?.length === 1 ? items[0].product_name : items && items.length > 1 ? `عدة منتجات (${items.length})` : null)

  return {
    ...row,
    notes: parsedNotes.customerNotes,
    quantity: row.quantity ?? 1,
    total_price: toNumber(row.total_price),
    subtotal_price: subtotalCents === null ? toNumber(row.total_price) : subtotalCents / 100,
    discount_amount: discountCents / 100,
    coupon_code: row.coupon_code ?? metadata?.coupon_code ?? null,
    items,
    product_name: productName,
    product_slug: row.products?.slug ?? null,
  }
}

export function buildProductWritePayload(input: ProductWriteInput, categories: Category[]): Partial<ProductRow> {
  const images = normalizeImages(input.images)
  const categorySlug = input.category?.trim() || 'other'
  const categoryRecord = categories.find((item) => item.slug === categorySlug)
  const priceOnInquiry = toBoolean(input.price_on_inquiry, false)
  const numericPrice = toNumber(input.price)

  return {
    name: input.name.trim(),
    slug: slugify(input.name),
    description: input.description?.trim() || null,
    price: priceOnInquiry ? 0 : numericPrice ?? 0,
    original_price: toNumber(input.original_price),
    discount_percentage: toNumber(input.discount_percentage),
    model: input.model?.trim() || 'غير محدد',
    storage: input.storage_size?.trim() || '128GB',
    storage_size: input.storage_size?.trim() || '128GB',
    color: input.color?.trim() || 'أسود',
    color_hex: null,
    condition: normalizeCondition(input.condition),
    battery_health: input.battery_health ?? null,
    network: DEFAULT_NETWORK,
    images,
    in_stock: toBoolean(input.in_stock, true),
    stock_quantity: toBoolean(input.in_stock, true) ? Math.max(images.length > 0 ? 1 : 1, 1) : 0,
    is_featured: toBoolean(input.is_featured, false),
    is_visible: toBoolean(input.is_visible, true),
    warranty_days: 30,
    views_count: 0,
    is_tax_exempt: toBoolean(input.is_tax_exempt, true),
    tax_value: toNumber(input.tax_value),
    category: categorySlug,
    category_id: input.category_id ?? categoryRecord?.id ?? null,
    price_on_inquiry: priceOnInquiry,
    grade: input.grade?.trim() || null,
    is_available: toBoolean(input.is_available, true),
    updated_at: new Date().toISOString(),
  }
}

export function getConditionLabel(condition: ProductCondition): string {
  return CONDITION_LABELS[condition]
}

export function parseSearchValue(value: string | null): string {
  return (value ?? '').trim().toLowerCase()
}

export function matchesSearch(product: Product, search: string): boolean {
  if (!search) return true

  const haystack = [
    product.name,
    product.device_model,
    product.description ?? '',
    product.color,
    product.storage_size,
    product.category_name_ar ?? '',
  ]
    .join(' ')
    .toLowerCase()

  return haystack.includes(search)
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

  if (!product.price_on_inquiry && typeof product.price === 'number' && product.price > 0) {
    lines.push(`💰 *السعر:* ${product.price.toLocaleString('ar-EG')} جنيه`)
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
