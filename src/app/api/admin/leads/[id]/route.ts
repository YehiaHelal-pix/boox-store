import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { updateRowById } from '@/lib/sql-helpers'
import { LEAD_WRITE_COLUMNS } from '@/lib/supabase/queries'
import { fail, jsonError } from '@/lib/api-helpers'
import type { Lead } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonError('بيانات التحديث غير صالحة.', 400)
  }

  const allowedStatuses = ['new', 'contacted', 'deal_done', 'no_deal', 'follow_up'] as const
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    !('status' in body) ||
    typeof body.status !== 'string' ||
    !allowedStatuses.includes(body.status as typeof allowedStatuses[number])
  ) {
    return jsonError('حالة الاستفسار غير صالحة.', 400)
  }

  try {
    const data = await updateRowById<Lead>(
      'public.leads',
      { status: body.status },
      ['status'],
      id,
    )

    if (!data) {
      return jsonError('الاستفسار غير موجود.', 404)
    }

    await logAdminActivity({
      action: 'update_lead_status',
      entityType: 'lead',
      entityId: id,
      newData: { status: data.status },
    })

    return NextResponse.json(data)
  } catch (error) {
    return fail(error)
  }
}
