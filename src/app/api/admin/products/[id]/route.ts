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
import { buildProductWritePayload, normalizeCondition, normalizeProductRow, slugify, PRODUCT_WRITE_COLUMNS } from '@/lib/products'
import { updateRowById } from '@/lib/sql-helpers'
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
    const { input, uploadedImagePaths: paths } = await parseAdminProductFormData(formData)
    uploadedImagePaths = paths

    const categories = await getAdminProductCategories()
    const payload = buildProductWritePayload(
      {
        name: input.name?.trim() || existing.name,
        description: input.description ?? existing.description,
        price: input.price ?? (typeof existing.price === 'number' ? existing.price : Number(existing.price)),
        original_price: input.original_price ?? (typeof existing.original_price === 'number' ? existing.original_price : Number(existing.original_price)),
        discount_percentage: input.discount_percentage ?? existing.discount_percentage,
        model: input.model ?? existing.model,
        category: input.category?.trim() || existing.category,
        category_id: input.category_id ?? existing.category_id,
        storage_size: input.storage_size ?? existing.storage_size ?? existing.storage,
        color: input.color ?? existing.color,
        condition: normalizeCondition(input.condition ?? existing.condition),
        battery_health: input.battery_health ?? existing.battery_health,
        grade: input.grade ?? existing.grade,
        images: input.images ?? existing.images ?? [],
        in_stock: input.in_stock ?? existing.in_stock,
        is_featured: input.is_featured ?? existing.is_featured,
        is_visible: input.is_visible ?? existing.is_visible,
        is_available: input.is_available ?? existing.is_available,
        price_on_inquiry: input.price_on_inquiry ?? existing.price_on_inquiry,
        is_tax_exempt: input.is_tax_exempt ?? existing.is_tax_exempt,
        tax_value: input.tax_value ?? (typeof existing.tax_value === 'number' ? existing.tax_value : Number(existing.tax_value)),
      },
      categories,
    )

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
