import { query, queryOne } from '@/lib/db';
import { insertRow } from '@/lib/sql-helpers';
import { slugify } from '@/lib/products';
import type { Category, CustomerPaymentTracking, FilterDefinition, HomepageSection, Lead, OrderPaymentStatus, OrderRow, Product, ProductRow } from '@/types/database';

// Products with their images nested as `product_images`, the same shape the
// old Supabase select('*, product_images(*)') returned.
const PRODUCT_COLUMNS = `p.*,
  COALESCE(
    jsonb_agg(to_jsonb(pi) ORDER BY pi.display_order)
      FILTER (WHERE pi.id IS NOT NULL),
    '[]'::jsonb
  ) AS product_images`;
const PRODUCT_FROM = `FROM public.products p
  LEFT JOIN public.product_images pi ON pi.product_id = p.id`;

export async function getProducts(filters?: Record<string, string | string[]>) {
  const conditions: string[] = ['p.is_available = true'];
  const params: unknown[] = [];

  if (filters?.category) {
    params.push(filters.category);
    conditions.push(`p.category = $${params.length}`);
  }
  if (filters?.condition) {
    params.push(filters.condition);
    conditions.push(`p.condition = $${params.length}`);
  }

  return query<Product>(`
    SELECT ${PRODUCT_COLUMNS}
    ${PRODUCT_FROM}
    WHERE ${conditions.join(' AND ')}
    GROUP BY p.id
    ORDER BY p.display_order ASC
  `, params);
}

// Visible products for the sitemap — id/slug/updated_at only. A product
// appears only when the owner marked it visible AND it is available;
// hidden or unavailable products never become sitemap URLs.
// LIMIT 49995 caps the rows so the sitemap can never exceed the
// 50,000-URL protocol limit (5 static URLs + at most 49,995 product
// URLs) or balloon per-request.
export async function getVisibleProductsForSitemap() {
  return query<{ id: string; slug: string; updated_at: string }>(`
    SELECT id, slug, updated_at FROM public.products
    WHERE is_visible = true AND is_available = true
    ORDER BY updated_at DESC
    LIMIT 49995
  `);
}

export async function getSimilarProducts(category: string, excludeId: string) {
  return query<ProductRow>(`
    SELECT * FROM public.products
    WHERE category = $1 AND id <> $2 AND is_available = true AND is_visible = true
    ORDER BY created_at DESC
    LIMIT 6
  `, [category, excludeId]);
}

export async function getProductBySlug(slug: string) {
  return queryOne<Product>(`
    SELECT ${PRODUCT_COLUMNS}
    ${PRODUCT_FROM}
    WHERE p.slug = $1
    GROUP BY p.id
  `, [slug]);
}

// A product by id or, failing that, by slug (the [id] route accepts both).
export async function findProductByIdOrSlug(identifier: string) {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(identifier)

  if (isUuid) {
    const byId = await queryOne<ProductRow>(`
      SELECT * FROM public.products WHERE id = $1
    `, [identifier])
    if (byId) {
      return byId
    }
  }

  return queryOne<ProductRow>(`
    SELECT * FROM public.products WHERE slug = $1
  `, [identifier])
}

export async function getCategories() {
  return query<Category>(`
    SELECT * FROM public.categories
    WHERE is_active = true
    ORDER BY display_order ASC
  `);
}

// Categories keyed by both id and slug, for product normalization.
// With activeOnly, only active categories are included (the old
// eq('is_active', true) category queries).
const CATEGORY_MAP_CACHE_TTL_MS = 60_000
const categoryMapCache = new Map<boolean, { map: Map<string, Category>; expiresAt: number }>()
const categoryMapRequests = new Map<boolean, Promise<Map<string, Category>>>()

export async function getCategoryMap(activeOnly = false) {
  const cached = categoryMapCache.get(activeOnly)
  if (cached && cached.expiresAt > Date.now()) return cached.map

  const pending = categoryMapRequests.get(activeOnly)
  if (pending) return pending

  const request = query<Category>(activeOnly ? `
    SELECT * FROM public.categories WHERE is_active = true ORDER BY name_ar ASC
  ` : `
    SELECT * FROM public.categories ORDER BY name_ar ASC
  `).then((categories) => {
    const map = new Map<string, Category>()
    categories.forEach((category) => {
      map.set(category.id, category)
      map.set(category.slug, category)
    })
    categoryMapCache.set(activeOnly, { map, expiresAt: Date.now() + CATEGORY_MAP_CACHE_TTL_MS })
    return map
  }).finally(() => {
    categoryMapRequests.delete(activeOnly)
  })

  categoryMapRequests.set(activeOnly, request)
  return request
}

// A product slug that does not collide with an existing product.
export async function resolveUniqueProductSlug(baseName: string) {
  const baseSlug = slugify(baseName);
  const existing = await queryOne<{ id: string }>(`
    SELECT id FROM public.products WHERE slug = $1
  `, [baseSlug]);

  if (!existing) {
    return baseSlug;
  }

  return `${baseSlug}-${Date.now()}`;
}

export async function getFilterDefinitions(categoryId?: string) {
  if (categoryId) {
    return query<FilterDefinition>(`
      SELECT * FROM public.filter_definitions
      WHERE is_active = true AND category_id = $1
      ORDER BY display_order ASC
    `, [categoryId]);
  }
  return query<FilterDefinition>(`
    SELECT * FROM public.filter_definitions
    WHERE is_active = true
    ORDER BY display_order ASC
  `);
}

export async function getHomepageSections() {
  return query<HomepageSection>(`
    SELECT * FROM public.homepage_sections
    WHERE is_active = true
    ORDER BY display_order ASC
  `);
}

export const LEAD_WRITE_COLUMNS = [
  'product_id',
  'product_name',
  'customer_name',
  'customer_phone',
  'customer_message',
  'source',
  'status',
  'admin_notes',
] as const;

export const FILTER_WRITE_COLUMNS = [
  'category_id',
  'field_name',
  'label_ar',
  'filter_type',
  'filter_options',
  'display_order',
  'is_active',
] as const;

export const HOMEPAGE_SECTION_WRITE_COLUMNS = [
  'section_key',
  'title_ar',
  'subtitle_ar',
  'display_order',
  'is_active',
  'config',
] as const;

export async function createLead(data: Partial<Lead>) {
  return insertRow<Lead>('public.leads', data as Record<string, unknown>, LEAD_WRITE_COLUMNS);
}

// --- Orders (with the joined product name/slug, the shape the old
// select('*, products(name, slug)') returned) ---------------------------

const ORDER_WITH_PRODUCT = `o.*,
  CASE WHEN p.id IS NULL THEN NULL
       ELSE jsonb_build_object('name', p.name, 'slug', p.slug)
  END AS products`;
const ORDER_FROM = `FROM public.orders o
  LEFT JOIN public.products p ON p.id = o.product_id`;

export type OrderWithProduct = OrderRow & {
  products?: { name: string; slug: string } | null;
};

export async function listOrdersWithProduct() {
  return query<OrderWithProduct>(`
    SELECT ${ORDER_WITH_PRODUCT}
    ${ORDER_FROM}
    ORDER BY o.created_at DESC
  `);
}

export async function getOrderWithProduct(id: string) {
  return queryOne<OrderWithProduct>(`
    SELECT ${ORDER_WITH_PRODUCT}
    ${ORDER_FROM}
    WHERE o.id = $1
  `, [id]);
}

export async function submitOrderPaymentProof(
  orderNumber: string,
  customerPhone: string,
  paymentMethod: 'vodafone_cash' | 'instapay',
  transactionReference: string,
  receiptUrl: string,
): Promise<OrderRow | null> {
  return queryOne<OrderRow>(`
    UPDATE public.orders
    SET payment_status = 'waiting_confirmation',
        payment_method = $3,
        payment_transaction_reference = $4,
        payment_receipt_url = $5,
        payment_rejection_reason = NULL,
        payment_verified_by = NULL,
        payment_verified_at = NULL,
        updated_at = now()
    WHERE order_number = $1
      AND customer_phone = $2
      AND status = 'pending'
      AND payment_status IN ('not_submitted', 'rejected')
    RETURNING *
  `, [orderNumber, customerPhone, paymentMethod, transactionReference, receiptUrl]);
}

export async function reviewOrderPayment(
  orderId: string,
  decision: Extract<OrderPaymentStatus, 'verified' | 'rejected'>,
  adminUserId: string,
  rejectionReason: string | null,
): Promise<OrderRow | null> {
  return queryOne<OrderRow>(`
    WITH updated AS (
      UPDATE public.orders
      SET payment_status = $2,
          payment_rejection_reason = $4,
          payment_verified_by = CASE WHEN $2 = 'verified' THEN $3 ELSE NULL END,
          payment_verified_at = CASE WHEN $2 = 'verified' THEN now() ELSE NULL END,
          status = CASE WHEN $2 = 'verified' THEN 'confirmed' ELSE status END,
          updated_at = now()
      WHERE id = $1 AND status = 'pending' AND payment_status = 'waiting_confirmation'
      RETURNING *
    ), audit AS (
      INSERT INTO public.admin_activity_log (action, entity_type, entity_id, new_data)
      SELECT
        CASE WHEN $2 = 'verified' THEN 'verify_order_payment' ELSE 'reject_order_payment' END,
        'order',
        updated.id::text,
        to_jsonb(updated)
      FROM updated
      RETURNING entity_id
    )
    SELECT updated.*
    FROM updated
    INNER JOIN audit ON audit.entity_id = updated.id::text
  `, [orderId, decision, adminUserId, rejectionReason]);
}

export async function getCustomerPaymentTracking(orderNumber: string, customerPhone: string): Promise<CustomerPaymentTracking | null> {
  return queryOne<CustomerPaymentTracking>(`
    SELECT
      o.order_number,
      o.status,
      o.payment_status,
      o.payment_rejection_reason,
      o.created_at,
      o.updated_at,
      o.total_price,
      o.quantity,
      CASE
        WHEN p.name IS NOT NULL THEN p.name
        WHEN o.product_id IS NULL AND o.notes LIKE 'BOOX_ORDER_V1:%' THEN 'طلب متعدد المنتجات'
        ELSE NULL
      END AS product_name
    FROM public.orders o
    LEFT JOIN public.products p ON p.id = o.product_id
    WHERE o.order_number = $1 AND o.customer_phone = $2
  `, [orderNumber, customerPhone]);
}

/** Confirms the submitted phone belongs to this order before a receipt upload. */
export async function customerOwnsOrder(orderNumber: string, customerPhone: string): Promise<boolean> {
  const row = await queryOne<{ exists: boolean }>(`
    SELECT EXISTS (
      SELECT 1 FROM public.orders
      WHERE order_number = $1 AND customer_phone = $2
    ) AS exists
  `, [orderNumber, customerPhone]);
  return row?.exists === true;
}

export async function getFeaturedProducts() {
  return query<Product>(`
    SELECT ${PRODUCT_COLUMNS}
    ${PRODUCT_FROM}
    WHERE p.is_featured = true AND p.is_available = true
    GROUP BY p.id
    ORDER BY p.display_order ASC
  `);
}

export async function getNewArrivals() {
  return query<Product>(`
    SELECT ${PRODUCT_COLUMNS}
    ${PRODUCT_FROM}
    WHERE p.is_new_arrival = true AND p.is_available = true
    GROUP BY p.id
    ORDER BY p.created_at DESC
    LIMIT 10
  `);
}
