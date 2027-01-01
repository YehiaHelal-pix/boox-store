import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import {
  buildAdminCategoryMap,
  findAdminProduct,
  getAdminProductCategories,
  parseAdminProductFormData,
  removeUploadedProductImages,
} from '@/lib/admin-products'
import { applyOwnerPricing, mergeProductUpdate, normalizeProductRow, slugify, PRODUCT_WRITE_COLUMNS } from '@/lib/products'
import { updateRowById } from '@/lib/sql-helpers'
import { query } from '@/lib/db'
import { fail, jsonError } from '@/lib/api-helpers'
import type { ProductRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  let uploadedImagePaths: string[] = []

  try {
    const { id } = await params
    const existing = await findAdminProduct(id)

    if (!existing) {
      return jsonError('المنتج غير موجود', 404)
    }

    const formData = await request.formData()
    const { input: rawInput, uploadedImagePaths: paths } = await parseAdminProductFormData(formData)
    // A new non-hidden price clears stale quote flags only; it never
    // unhides a row the owner hid (see applyOwnerPricing).
    const input = applyOwnerPricing(existing, rawInput)
    uploadedImagePaths = paths

    const categories = await getAdminProductCategories()
    // One write contract: partial update, untouched fields preserved,
    // an explicit hide is never overridden by a price edit.
    const payload = mergeProductUpdate(existing, input, categories)
    payload.slug = input.name?.trim() && input.name.trim() !== existing.name ? slugify(input.name) : existing.slug

    const data = await updateRowById<ProductRow>(
      'public.products',
      { ...payload, updated_at: new Date().toISOString() } as Record<string, unknown>,
      PRODUCT_WRITE_COLUMNS,
      existing.id,
    )

    if (!data) {
      throw new Error('فشل تحديث المنتج')
    }

    await logAdminActivity({
      action: 'update_product',
      entityType: 'product',
      entityId: existing.id,
      oldData: existing as unknown as Record<string, unknown>,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(normalizeProductRow(data as ProductRow, buildAdminCategoryMap(categories), { isAdmin: true }))
  } catch (error) {
    await removeUploadedProductImages(uploadedImagePaths)
    return fail(error)
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const { id } = await params
    const existing = await findAdminProduct(id)

    if (!existing) {
      return jsonError('المنتج غير موجود', 404)
    }

    // One atomic delete: product_images rows cascade with the product.
    // RETURNING proves a row was actually removed (RLS can otherwise
    // delete zero rows silently and fake success).
    const deleted = await query<{ id: string }>(
      'DELETE FROM public.products WHERE id = $1 RETURNING id',
      [existing.id],
    )
    if (deleted.length === 0) {
      return jsonError('فشل حذف المنتج', 500)
    }

    await logAdminActivity({
      action: 'delete_product',
      entityType: 'product',
      entityId: existing.id,
      oldData: existing as unknown as Record<string, unknown>,
    })

    return NextResponse.json({ ok: true, id: existing.id })
  } catch (error) {
    return fail(error)
  }
}
