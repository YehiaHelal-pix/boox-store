import { NextRequest, NextResponse } from 'next/server'
import { getAdminAuthState, requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import {
  buildProductWritePayload,
  normalizeProductRow,
  normalizeCondition,
  parseSearchValue,
  PRODUCT_WRITE_COLUMNS,
} from '@/lib/products'
import { query } from '@/lib/db'
import { ConditionBuilder, insertRow } from '@/lib/sql-helpers'
import { getCategoryMap, resolveUniqueProductSlug } from '@/lib/supabase/queries'
import { fail, jsonError } from '@/lib/api-helpers'
import type { ProductRow, ProductWriteInput } from '@/types/database'

export const dynamic = 'force-dynamic'

function parseListParam(value: string | null): string[] {
  if (!value) return []
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const { isAdmin } = await getAdminAuthState()
    const categoryMap = await getCategoryMap()

    const search = parseSearchValue(searchParams.get('search'))
    const condition = parseListParam(searchParams.get('condition')).map(normalizeCondition)
    const colors = parseListParam(searchParams.get('color'))
    const storageSizes = parseListParam(searchParams.get('storage'))
    const featured = searchParams.get('featured')
    const requestedLimit = searchParams.get('limit')
    const limit = requestedLimit === null ? null : Number(requestedLimit)
    if (limit !== null && (!Number.isInteger(limit) || limit < 1 || limit > 200)) {
      return jsonError('قيمة حد المنتجات غير صالحة', 400)
    }
    // ids: fetch specific products (RecentlyViewed). Non-admin requests
    // still get the availability/visibility filter (see below) — ids never
    // bypass it.
    const ids = parseListParam(searchParams.get('ids'))
    // min_price uses Number(param ?? '') = 0 when absent, so `price >= 0`
    // is always applied — the original `gte` behavior, preserved.
    const minPrice = Number(searchParams.get('min_price') ?? '')
    const maxPrice = Number(searchParams.get('max_price') ?? '')
    const batteryMin = Number(searchParams.get('battery_min') ?? '')

    const where = new ConditionBuilder()
    // Security: the visibility filter applies to every non-admin request,
    // including ?ids= lookups (RecentlyViewed) — hidden products and their
    // cost fields must never leak to the public storefront.
    if (!isAdmin) {
      where.raw('is_available = true').raw('is_visible = true')
    }
    const category = searchParams.get('category')
    const model = searchParams.get('model')?.trim() ?? ''
    if (model.length > 120) {
      return jsonError('قيمة الموديل طويلة أكثر من اللازم', 400)
    }
    if (model) where.eq('model', model)
    if (category) where.eq('category', category)
    if (ids.length > 0) where.in('id', ids)
    if (condition.length === 1) where.eq('condition', condition[0])
    if (condition.length > 1) where.in('condition', condition)
    if (colors.length === 1) where.eq('color', colors[0])
    if (colors.length > 1) where.in('color', colors)
    if (storageSizes.length === 1) where.eq('storage_size', storageSizes[0])
    if (storageSizes.length > 1) where.in('storage_size', storageSizes)
    if (!Number.isNaN(minPrice)) where.gte('price', minPrice)
    if (!Number.isNaN(maxPrice) && maxPrice > 0) where.lte('price', maxPrice)
    if (!Number.isNaN(batteryMin) && batteryMin > 0) where.gte('battery_health', batteryMin)
    if (featured === '1' || featured === 'true') where.raw('is_featured = true')

    const { where: whereSql, params } = where.build()
    const rows = await query<ProductRow>(
      `SELECT * FROM public.products ${whereSql} ORDER BY created_at DESC${limit === null ? '' : ` LIMIT $${params.length + 1}`}`,
      limit === null ? params : [...params, limit],
    )

    const products = rows
      .map((row) => normalizeProductRow(row, categoryMap, { isAdmin }))
      .filter((product) => {
        if (!search) return true
        return [
          product.name,
          product.device_model,
          product.description ?? '',
          product.storage_size,
          product.color,
          product.category_name_ar ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(search)
      })

    return NextResponse.json(products, {
      headers: { 'Cache-Control': 'private, no-store, max-age=0' },
    })
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const body = (await request.json()) as ProductWriteInput

    if (!body.name?.trim()) {
      return jsonError('اسم المنتج مطلوب', 400)
    }

    if (!body.category?.trim()) {
      return jsonError('القسم مطلوب', 400)
    }

    if (!body.price_on_inquiry && (body.price === null || body.price === undefined || Number(body.price) < 0)) {
      return jsonError('السعر مطلوب', 400)
    }

    const categoryMap = await getCategoryMap()
    // The map keys each category twice (by id and by slug); dedupe for the
    // payload builder, which expects one entry per category.
    const categories = [...new Set(categoryMap.values())]
    const payload = buildProductWritePayload(body, categories)
    payload.slug = await resolveUniqueProductSlug(body.name)
    payload.created_at = new Date().toISOString()

    const data = await insertRow<ProductRow>(
      'public.products',
      payload as Record<string, unknown>,
      PRODUCT_WRITE_COLUMNS,
    )

    if (!data) {
      return jsonError('فشل إنشاء المنتج', 500)
    }

    await logAdminActivity({
      action: 'create_product',
      entityType: 'product',
      entityId: data.id,
      newData: payload as Record<string, unknown>,
    })

    return NextResponse.json(normalizeProductRow(data as ProductRow, categoryMap, { isAdmin: true }), { status: 201 })
  } catch (error) {
    return fail(error)
  }
}
