import { isStorePreview, previewProducts } from '@/lib/store-preview'
import { NextRequest, NextResponse } from 'next/server'
import { getAdminAuthState, requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { buildProductWritePayload, normalizeProductRow, normalizeCondition, slugify, PRODUCT_WRITE_COLUMNS } from '@/lib/products'
import { updateRowById } from '@/lib/sql-helpers'
import { findProductByIdOrSlug, getCategoryMap } from '@/lib/supabase/queries'
import { fail, jsonError } from '@/lib/api-helpers'
import type { ProductRow, ProductWriteInput } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    if (isStorePreview()) {
      const product = previewProducts.find(item => item.id === id || item.slug === id)
      return product ? NextResponse.json(product) : jsonError('المنتج غير موجود', 404)
    }
    const product = await findProductByIdOrSlug(id)

    if (!product) {
      return jsonError('المنتج غير موجود', 404)
    }

    const { isAdmin } = await getAdminAuthState()

    if (!isAdmin && (!(product.is_available ?? true) || !(product.is_visible ?? true))) {
      return jsonError('المنتج غير متاح', 404)
    }

    const categoryMap = await getCategoryMap()

    return NextResponse.json(normalizeProductRow(product, categoryMap, { isAdmin }))
  } catch (error) {
    return fail(error)
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const { id } = await params
    const existing = await findProductByIdOrSlug(id)

    if (!existing) {
      return jsonError('المنتج غير موجود', 404)
    }

    const body = (await request.json()) as Partial<ProductWriteInput>
    const categoryMap = await getCategoryMap()
    const categories = [...new Set(categoryMap.values())]
    const payload = buildProductWritePayload(
      {
        name: body.name ?? existing.name,
        description: body.description ?? existing.description,
        price: body.price ?? (typeof existing.price === 'number' ? existing.price : Number(existing.price)),
        original_price:
          body.original_price ?? (typeof existing.original_price === 'number' ? existing.original_price : Number(existing.original_price)),
        discount_percentage: body.discount_percentage ?? existing.discount_percentage,
        model: body.model ?? existing.model,
        category: body.category ?? existing.category,
        category_id: body.category_id ?? existing.category_id,
        storage_size: body.storage_size ?? existing.storage_size ?? existing.storage,
        color: body.color ?? existing.color,
        condition: normalizeCondition(body.condition ?? existing.condition),
        battery_health: body.battery_health ?? existing.battery_health,
        grade: body.grade ?? existing.grade,
        images: body.images ?? existing.images ?? [],
        in_stock: body.in_stock ?? existing.in_stock,
        is_featured: body.is_featured ?? existing.is_featured,
        is_visible: body.is_visible ?? existing.is_visible,
        is_available: body.is_available ?? existing.is_available,
        price_on_inquiry: body.price_on_inquiry ?? existing.price_on_inquiry,
        is_tax_exempt: body.is_tax_exempt ?? existing.is_tax_exempt,
        tax_value:
          body.tax_value ?? (typeof existing.tax_value === 'number' ? existing.tax_value : Number(existing.tax_value)),
      },
      categories,
    )

    if (body.name?.trim() && body.name.trim() !== existing.name) {
      payload.slug = slugify(body.name)
    } else {
      payload.slug = existing.slug
    }

    const data = await updateRowById<ProductRow>(
      'public.products',
      { ...payload, updated_at: new Date().toISOString() } as Record<string, unknown>,
      PRODUCT_WRITE_COLUMNS,
      existing.id,
    )

    if (!data) {
      return jsonError('فشل تحديث المنتج', 500)
    }

    await logAdminActivity({
      action: 'update_product',
      entityType: 'product',
      entityId: existing.id,
      oldData: existing as unknown as Record<string, unknown>,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(normalizeProductRow(data as ProductRow, categoryMap, { isAdmin: true }))
  } catch (error) {
    return fail(error)
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const { id } = await params
    const existing = await findProductByIdOrSlug(id)

    if (!existing) {
      return jsonError('المنتج غير موجود', 404)
    }

    // Soft delete: hide the product instead of removing it.
    const data = await updateRowById<ProductRow>(
      'public.products',
      { is_available: false, is_visible: false, updated_at: new Date().toISOString() },
      ['is_available', 'is_visible', 'updated_at'],
      existing.id,
    )

    if (!data) {
      return jsonError('فشل حذف المنتج', 500)
    }

    await logAdminActivity({
      action: 'soft_delete_product',
      entityType: 'product',
      entityId: existing.id,
      oldData: existing as unknown as Record<string, unknown>,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    return fail(error)
  }
}
