import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import {
  buildAdminCategoryMap,
  getAdminProductCategories,
  parseAdminProductFormData,
  removeUploadedProductImages,
  resolveUniqueProductSlug,
} from '@/lib/admin-products'
import { buildProductWritePayload, normalizeProductRow, PRODUCT_WRITE_COLUMNS } from '@/lib/products'
import { insertRow } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import type { ProductRow, ProductWriteInput } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  let uploadedImagePaths: string[] = []

  try {
    const formData = await request.formData()
    const { input, uploadedImagePaths: paths } = await parseAdminProductFormData(formData)
    uploadedImagePaths = paths

    if (!input.name?.trim()) {
      await removeUploadedProductImages(uploadedImagePaths)
      return jsonError('اسم المنتج مطلوب', 400)
    }

    if (!input.category?.trim() && !input.category_id) {
      await removeUploadedProductImages(uploadedImagePaths)
      return jsonError('القسم مطلوب', 400)
    }

    if (!input.price_on_inquiry && (input.price === null || input.price === undefined || Number(input.price) < 0)) {
      await removeUploadedProductImages(uploadedImagePaths)
      return jsonError('السعر مطلوب', 400)
    }

    const categories = await getAdminProductCategories()
    const payload = buildProductWritePayload(input as ProductWriteInput, categories)
    payload.slug = await resolveUniqueProductSlug(input.name)
    payload.created_at = new Date().toISOString()

    const data = await insertRow<ProductRow>(
      'public.products',
      payload as Record<string, unknown>,
      PRODUCT_WRITE_COLUMNS,
    )

    if (!data) {
      throw new Error('فشل إنشاء المنتج')
    }

    await logAdminActivity({
      action: 'create_product',
      entityType: 'product',
      entityId: data.id,
      newData: payload as Record<string, unknown>,
    })

    return NextResponse.json(normalizeProductRow(data as ProductRow, buildAdminCategoryMap(categories), { isAdmin: true }), { status: 201 })
  } catch (error) {
    await removeUploadedProductImages(uploadedImagePaths)
    return fail(error)
  }
}
