import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { countRows, deleteRowById, updateRowById } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import type { Category } from '@/types/database'

export const dynamic = 'force-dynamic'

// Columns a client is allowed to update on a category. The raw request body
// is never used as SQL directly.
const CATEGORY_UPDATE_COLUMNS = [
  'name',
  'name_ar',
  'name_en',
  'slug',
  'description',
  'icon',
  'display_order',
  'is_active',
] as const

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const body = (await request.json()) as Record<string, unknown>

    const data = await updateRowById<Category>(
      'public.categories',
      body,
      CATEGORY_UPDATE_COLUMNS,
      id,
    )

    if (!data) {
      // The original had no existence check: updating a missing id failed
      // inside .single() and surfaced as a 500. Keep that status code.
      return jsonError('القسم غير موجود', 500)
    }

    await logAdminActivity({
      action: 'update_category',
      entityType: 'category',
      entityId: id,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(data)
  } catch (error) {
    return fail(error)
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    // Check if products are linked
    const linkedCount = await countRows('public.products', 'category_id = $1', [id])
    if (linkedCount > 0) {
      return jsonError('لا يمكن حذف القسم لأنه يحتوي على منتجات مرتبطة به', 400)
    }

    await deleteRowById('public.categories', id)

    await logAdminActivity({
      action: 'delete_category',
      entityType: 'category',
      entityId: id,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    return fail(error)
  }
}
