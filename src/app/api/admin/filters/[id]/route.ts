import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { deleteRowById, updateRowById } from '@/lib/sql-helpers'
import { FILTER_WRITE_COLUMNS } from '@/lib/supabase/queries'
import { errorMessage, jsonError } from '@/lib/api-helpers'
import type { FilterDefinition } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return jsonError('Internal Server Error', 500)
  }

  try {
    // The original failed inside .single() when the id did not exist;
    // that surfaced as a 500. Keep the status.
    const data = await updateRowById<FilterDefinition>(
      'public.filter_definitions',
      body,
      FILTER_WRITE_COLUMNS,
      id,
    )

    if (!data) {
      return jsonError('الفلتر غير موجود', 500)
    }

    await logAdminActivity({
      action: 'update_filter',
      entityType: 'filter',
      entityId: id,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(data)
  } catch (error) {
    return jsonError(errorMessage(error), 500)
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
    return jsonError(errorMessage(error), 500)
  }
}
