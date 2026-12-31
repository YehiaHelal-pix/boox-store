import { isStorePreview, previewProducts } from '@/lib/store-preview'
import { NextRequest, NextResponse } from 'next/server'
import { getAdminAuthState, requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { applyOwnerPricing, mergeProductUpdate, normalizeProductRow, slugify, PRODUCT_WRITE_COLUMNS } from '@/lib/products'
import { updateRowById } from '@/lib/sql-helpers'
import { findProductByIdOrSlug, getCategoryMap } from '@/lib/supabase/queries'
import { fail, jsonError } from '@/lib/api-helpers'
import {
  canonicalModelKey,
  findModelCatalogEntry,
  isKnownHiddenModel,
  modelCatalogProduct,
  hiddenModelKeysFromRows,
  rememberHiddenModelKeys,
} from '@/lib/model-catalog'
import { fetchModelVisibilityRows } from '@/lib/hidden-models'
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
      const entry = findModelCatalogEntry(id)
      if (entry) {
        // A model the owner hid (seeded row or a real product) must not
        // come back through its static entry.
        const { isAdmin: entryAdmin } = await getAdminAuthState().catch(() => ({ isAdmin: false }))
        if (!entryAdmin) {
          if (isKnownHiddenModel(entry)) return jsonError('المنتج غير موجود', 404)
          const rows = await fetchModelVisibilityRows()
          const hiddenKeys = hiddenModelKeysFromRows(rows)
          rememberHiddenModelKeys(hiddenKeys)
          if (hiddenKeys.includes(canonicalModelKey(entry.name))) {
            return jsonError('المنتج غير موجود', 404)
          }
        }
        return NextResponse.json(modelCatalogProduct(entry))
      }
      return jsonError('المنتج غير موجود', 404)
    }

    const { isAdmin } = await getAdminAuthState()

    if (!isAdmin && (!(product.is_available ?? true) || !(product.is_visible ?? true))) {
      return jsonError('المنتج غير متاح', 404)
    }

    const categoryMap = await getCategoryMap()

    return NextResponse.json(normalizeProductRow(product, categoryMap, { isAdmin }))
  } catch (error) {
    const { id } = await params
    const entry = findModelCatalogEntry(id)
    if (entry && !isKnownHiddenModel(entry)) return NextResponse.json(modelCatalogProduct(entry))
    if (entry) return jsonError('المنتج غير موجود', 404)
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

    const rawBody = (await request.json()) as Partial<ProductWriteInput>
    const body = applyOwnerPricing(existing, rawBody)
    const categoryMap = await getCategoryMap()
    const categories = [...new Set(categoryMap.values())]
    // One write contract: partial update, untouched fields preserved,
    // an explicit hide is never overridden by a price edit.
    const payload = mergeProductUpdate(existing, body, categories)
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
