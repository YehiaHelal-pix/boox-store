import { isStorePreview, previewProducts } from '@/lib/store-preview'
import { NextRequest, NextResponse } from 'next/server'
import { getAdminAuthState, requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import {
  buildProductWritePayload,
  normalizeProductRow,
  shownPrice,
  normalizeCondition,
  parseSearchValue,
  PRODUCT_WRITE_COLUMNS,
} from '@/lib/products'
import { query } from '@/lib/db'
import { ConditionBuilder, insertRow } from '@/lib/sql-helpers'
import { getCategoryMap, resolveUniqueProductSlug } from '@/lib/supabase/queries'
import { fail, jsonError } from '@/lib/api-helpers'
import {
  knownHiddenModelKeys,
  mergeModelCatalog,
  hiddenModelKeysFromRows,
  productModelKeys,
  rememberHiddenModelKeys,
} from '@/lib/model-catalog'
import { searchTextMatches } from '@/lib/search-text'
import { fetchModelVisibilityRows } from '@/lib/hidden-models'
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
  if (isStorePreview()) { return NextResponse.json(previewProducts) }
  const searchParams = request.nextUrl.searchParams
  // The owner area asks for scope=admin and only ever sees real DB rows.
  // The public storefront merges the static model catalog (quote-only)
  // with real products, so an empty/unreachable database still shows
  // every model with its photos instead of an empty shop.
  const adminScope = searchParams.get('scope') === 'admin'
  const search = parseSearchValue(searchParams.get('search'))
  // Effective filters only: featured/offers count when actually on
  // (1/true — featured=0 must not exclude models while returning
  // unfeatured DB rows), and condition counts only when it names a
  // real condition. Client and server agree on every combination.
  const featuredOnly = ['1', 'true'].includes(searchParams.get('featured') ?? '')
  const offersParam = ['1', 'true'].includes(searchParams.get('offers') ?? '')
  const conditionParam = parseListParam(searchParams.get('condition'))
    .map(normalizeCondition)
    .filter((value): value is NonNullable<typeof value> => value !== null)
  const catalogFilter: import('@/lib/model-catalog').CatalogFilter = {
    category: searchParams.get('category'),
    search,
    ids: parseListParam(searchParams.get('ids')),
    unitOnly: Boolean(
      conditionParam.length > 0 || searchParams.get('color') ||
      searchParams.get('storage') ||
      Number(searchParams.get('battery_min') ?? '') > 0 ||
      featuredOnly || offersParam ||
      Number(searchParams.get('min_price') ?? '') > 0 ||
      Number(searchParams.get('max_price') ?? '') > 0,
    ),
  }
  // Partial failures must neither drop priced products nor resurrect
  // hidden ones: auth/category reads degrade independently, and only
  // the main products query falling over triggers the static fallback.
  let isAdmin = false
  try {
    isAdmin = (await getAdminAuthState()).isAdmin
  } catch (error) {
    console.error('Products API auth check failed; treating as public:', error instanceof Error ? error.message : error)
  }
  let categoryMap = new Map()
  try {
    categoryMap = await getCategoryMap()
  } catch (error) {
    console.error('Products API category read failed; continuing without it:', error instanceof Error ? error.message : error)
  }
  try {
    const condition = conditionParam
    const colors = parseListParam(searchParams.get('color'))
    const storageSizes = parseListParam(searchParams.get('storage'))
    // ids: fetch specific products (RecentlyViewed). Non-admin requests
    // still get the availability/visibility filter (see below) — ids never
    // bypass it.
    const ids = parseListParam(searchParams.get('ids'))
    const minPrice = searchParams.has('min_price') ? Number(searchParams.get('min_price')) : NaN
    const maxPrice = searchParams.has('max_price') ? Number(searchParams.get('max_price')) : NaN
    const batteryMin = Number(searchParams.get('battery_min') ?? '')

    const where = new ConditionBuilder()
    // Security: the visibility filter applies to every non-admin request,
    // including ?ids= lookups (RecentlyViewed) — hidden products and their
    // cost fields must never leak to the public storefront.
    if (!isAdmin) {
      where.raw('is_available = true').raw('is_visible = true')
    }
    const category = searchParams.get('category')
    if (category) where.eq('category', category)
    if (ids.length > 0) where.in('id', ids)
    if (condition.length === 1) where.eq('condition', condition[0])
    if (condition.length > 1) where.in('condition', condition)
    if (colors.length === 1) where.eq('color', colors[0])
    if (colors.length > 1) where.in('color', colors)
    if (storageSizes.length === 1) where.eq('storage_size', storageSizes[0])
    if (storageSizes.length > 1) where.in('storage_size', storageSizes)
    if ((!Number.isNaN(minPrice) && minPrice > 0) || (!Number.isNaN(maxPrice) && maxPrice > 0)) {
      // A price band must not reveal a hidden/inquiry/used price by
      // inclusion: only publicly-priced rows may match a band.
      if (!isAdmin) {
        where.raw("condition = 'new'").raw('price_on_inquiry IS NOT TRUE').raw('price_hidden IS NOT TRUE')
      }
      if (!Number.isNaN(minPrice) && minPrice > 0) where.gte('price', minPrice)
      if (!Number.isNaN(maxPrice) && maxPrice > 0) where.lte('price', maxPrice)
    }
    if (!Number.isNaN(batteryMin) && batteryMin > 0) where.gte('battery_health', batteryMin)
    if (featuredOnly) where.raw('is_featured = true')

    const { where: whereSql, params } = where.build()
    const rows = await query<ProductRow>(
      `SELECT * FROM public.products ${whereSql} ORDER BY created_at DESC`,
      params,
    )

    const offersOnly = offersParam
    const products = rows
      .map((row) => normalizeProductRow(row, categoryMap, { isAdmin }))
      // Offers = the same rule the client applies: a publicly shown
      // price with a higher original price. Quote-only/hidden/used
      // rows never appear as offers, server and client agree.
      .filter((product) => {
        if (!offersOnly) return true
        const price = shownPrice(product)
        return price !== null && product.original_price !== null && product.original_price > price
      })
      .filter((product) => {
        if (!search) return true
        return searchTextMatches(
          [
            product.name,
            product.device_model,
            product.model,
            product.slug.replace(/-/g, ' '),
            product.description ?? '',
            product.storage_size,
            product.color,
            product.category_name_ar ?? '',
          ].join(' '),
          search,
        )
      })

    if (adminScope) return NextResponse.json(products)
    if (isAdmin) return NextResponse.json(mergeModelCatalog(products, catalogFilter))

    // Owner-hidden/unavailable real products suppress their static
    // model too — hiding a product hides the model, it does not come
    // back as a quote-only card. If this read fails, serve the real
    // products alone rather than risk resurrecting a hidden model.
    try {
      const rows = await fetchModelVisibilityRows()
      const hiddenKeys = hiddenModelKeysFromRows(rows)
      rememberHiddenModelKeys(hiddenKeys)
      // Any hidden product also suppresses the static duplicate in
      // this list (a visible sibling already dedupes it anyway).
      catalogFilter.excludeModelKeys = rows
        .filter((row) => !(row.is_visible === true && row.is_available === true))
        .flatMap((row) => productModelKeys(row))
    } catch (error) {
      console.error('Products API hidden-model read failed; serving real products only:', error instanceof Error ? error.message : error)
      return NextResponse.json(products)
    }
    return NextResponse.json(mergeModelCatalog(products, catalogFilter))
  } catch (error) {
    if (!adminScope) {
      // Database unreachable: serve the static model catalog rather than
      // an empty storefront. It carries no prices or stock claims, and
      // hides this instance has already seen stay hidden.
      console.error('Products API fell back to static model catalog:', error instanceof Error ? error.message : error)
      catalogFilter.excludeModelKeys = knownHiddenModelKeys()
      return NextResponse.json(mergeModelCatalog([], catalogFilter))
    }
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
