import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { normalizeFilterWritePayload, FilterInputError } from '@/lib/admin-filters'
import { deleteRowById, updateRowById } from '@/lib/sql-helpers'
import { FILTER_WRITE_COLUMNS } from '@/lib/supabase/queries'
import { fail, jsonError } from '@/lib/api-helpers'
import type { FilterDefinition } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonError('بيانات الطلب غير صالحة.', 400)
  }

  try {
    const payload = normalizeFilterWritePayload(body)
    const data = await updateRowById<FilterDefinition>(
      'public.filter_definitions',
      payload,
      FILTER_WRITE_COLUMNS,
      id,
    )

    if (!data) {
      return jsonError('الفلتر غير موجود.', 404)
    }

    await logAdminActivity({
      action: 'update_filter',
      entityType: 'filter',
      entityId: id,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(data)
  } catch (error) {
    if (error instanceof FilterInputError) {
      return jsonError(error.message, 400)
    }
    return fail(error)
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  try {
    await deleteRowById('public.filter_definitions', id)

    await logAdminActivity({
      action: 'delete_filter',
      entityType: 'filter',
      entityId: id,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    return fail(error)
  }
}
