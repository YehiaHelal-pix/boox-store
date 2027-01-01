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

const PUBLIC_PRODUCT_COLUMNS = [
  'id', 'name', 'slug', 'description', 'price', 'original_price', 'model', 'storage',
  'storage_size', 'color', 'color_hex', 'condition', 'battery_health', 'network',
  'images', 'in_stock', 'stock_quantity', 'is_featured', 'is_visible', 'warranty_days',
  'views_count', 'created_at', 'updated_at', 'is_tax_exempt', 'tax_value', 'category',
  'category_id', 'price_on_inquiry', 'grade', 'is_available', 'name_ar', 'brand',
  'model_year', 'short_description', 'full_description', 'highlights', 'price_hidden',
  'discount_percentage', 'sim_type', 'region', 'face_id_status', 'screen_condition',
  'body_condition', 'processor', 'ram', 'battery_cycles', 'screen_size', 'network_type',
  'is_new_arrival', 'is_best_seller', 'show_on_homepage', 'homepage_section',
  'display_order', 'badge_text', 'badge_color', 'specs', 'in_the_box', 'meta_title',
  'meta_description',
].join(', ')

function paramsPlaceholder(index: number): string {
  return `${index}`
}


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
    if (search.length > 120) {
      return jsonError('عبارة البحث طويلة أكثر من اللازم', 400)
    }

    const condition = parseListParam(searchParams.get('condition')).map(normalizeCondition)
    const colors = parseListParam(searchParams.get('color'))
    const storageSizes = parseListParam(searchParams.get('storage'))
    const ids = parseListParam(searchParams.get('ids'))
    if ([condition, colors, storageSizes].some((values) => values.length > 20) || ids.length > 50) {
      return jsonError('عدد قيم التصفية أكبر من المسموح', 400)
    }

    const requestedLimit = searchParams.get('limit')
    const limit = requestedLimit === null ? (isAdmin ? 200 : 60) : Number(requestedLimit)
    const requestedOffset = searchParams.get('offset')
    const offset = requestedOffset === null ? 0 : Number(requestedOffset)
    if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
      return jsonError('قيمة حد المنتجات غير صالحة', 400)
    }
    if (!Number.isInteger(offset) || offset < 0 || offset > 10000) {
      return jsonError('قيمة بداية النتائج غير صالحة', 400)
    }

    const where = new ConditionBuilder()
    // Keep visibility restrictions on every public query, including ID lookups.
    if (!isAdmin) {
      where.raw('is_available = true').raw('is_visible = true')
    }

    const category = searchParams.get('category')?.trim() ?? ''
    const model = searchParams.get('model')?.trim() ?? ''
    if (category.length > 100) {
      return jsonError('قيمة القسم غير صالحة', 400)
    }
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

    const minPriceParam = searchParams.get('min_price')
    if (minPriceParam !== null) {
      const minPrice = Number(minPriceParam)
      if (!Number.isFinite(minPrice) || minPrice < 0) return jsonError('الحد الأدنى للسعر غير صالح', 400)
      where.gte('price', minPrice)
    }
    const maxPriceParam = searchParams.get('max_price')
    if (maxPriceParam !== null) {
      const maxPrice = Number(maxPriceParam)
      if (!Number.isFinite(maxPrice) || maxPrice < 0) return jsonError('الحد الأقصى للسعر غير صالح', 400)
      where.lte('price', maxPrice)
    }
    const batteryParam = searchParams.get('battery_min')
    if (batteryParam !== null) {
      const batteryMin = Number(batteryParam)
      if (!Number.isInteger(batteryMin) || batteryMin < 0 || batteryMin > 100) {
        return jsonError('قيمة صحة البطارية غير صالحة', 400)
      }
      if (batteryMin > 0) where.gte('battery_health', batteryMin)
    }

    if (search) {
      const placeholder = paramsPlaceholder(where.build().params.length + 1)
      where.raw(
        `(name ILIKE ${placeholder} OR model ILIKE ${placeholder} OR description ILIKE ${placeholder} OR color ILIKE ${placeholder} OR storage_size ILIKE ${placeholder} OR category IN (SELECT slug FROM public.categories WHERE name_ar ILIKE ${placeholder} OR name ILIKE ${placeholder}))`,
      )
    }

    const featured = searchParams.get('featured')
    if (featured === '1' || featured === 'true') where.raw('is_featured = true')

    const built = where.build()
    const whereSql = built.where
    const params = [...built.params]
    if (search) params.push(`%${search}%`)

    const sort = searchParams.get('sort') ?? 'newest'
    const orderBy = sort === 'price_asc'
      ? 'price ASC NULLS LAST, id ASC'
      : sort === 'price_desc'
        ? 'price DESC NULLS LAST, id DESC'
        : sort === 'name'
          ? 'name ASC, id ASC'
          : 'created_at DESC, id DESC'

    // Public catalog requests do not need internal cost, margin or admin-note columns.
    // The admin endpoint retains the full row shape for the product editor.
    const selectedColumns = isAdmin ? '*' : PUBLIC_PRODUCT_COLUMNS
    const rows = await query<ProductRow>(
      `SELECT ${selectedColumns} FROM public.products ${whereSql} ORDER BY ${orderBy} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit + 1, offset],
    )

    const hasMore = rows.length > limit
    const pageRows = hasMore ? rows.slice(0, limit) : rows
    const products = pageRows.map((row) => normalizeProductRow(row, categoryMap, { isAdmin }))

    return NextResponse.json(products, {
      headers: {
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Has-More': String(hasMore),
      },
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
