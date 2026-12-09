import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { isValidPhone } from '@/lib/products'
import { queryOne } from '@/lib/db'
import { insertRow, selectRows, updateRowById } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import type { MaintenanceRequest } from '@/types/database'

export const dynamic = 'force-dynamic'

const MAINTENANCE_WRITE_COLUMNS = [
  'customer_name',
  'customer_phone',
  'device_model',
  'issue_description',
  'notes',
  'media_urls',
] as const

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const rows = await selectRows<MaintenanceRequest>('public.maintenance_requests', {
      orderBy: 'created_at DESC',
    })
    return NextResponse.json(rows)
  } catch (error) {
    return fail(error)
  }
}

// Public maintenance submission (MaintenanceForm + the services page).
export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'maintenance', 10, 60_000)
  if (limited) return limited
  try {
    const body = (await request.json()) as Partial<MaintenanceRequest>

    if (!body.customer_name?.trim()) {
      return jsonError('الاسم مطلوب', 400)
    }
    if (!body.customer_phone?.trim() || !isValidPhone(body.customer_phone)) {
      return jsonError('من فضلك أدخل رقم هاتف صحيح', 400)
    }
    if (!body.device_model?.trim()) {
      return jsonError('اختار نوع الجهاز', 400)
    }
    if (!body.issue_description?.trim()) {
      return jsonError('اكتب وصف المشكلة', 400)
    }

    const data = await insertRow<MaintenanceRequest>(
      'public.maintenance_requests',
      {
        customer_name: body.customer_name.trim(),
        customer_phone: body.customer_phone.trim(),
        device_model: body.device_model.trim(),
        issue_description: body.issue_description.trim(),
        notes: body.notes?.trim() || null,
        media_urls: body.media_urls ?? [],
      },
      MAINTENANCE_WRITE_COLUMNS,
    )

    if (!data) {
      return jsonError('فشل إرسال طلب الصيانة', 500)
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    return fail(error)
  }
}

export async function PUT(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const body = (await request.json()) as {
      id?: string
      status?: MaintenanceRequest['status']
      admin_reply?: string
      notes?: string
    }

    if (!body.id) {
      return jsonError('رقم الطلب غير موجود', 400)
    }

    const previous = await queryOne<MaintenanceRequest>(
      `SELECT * FROM public.maintenance_requests WHERE id = $1`,
      [body.id],
    )

    if (!previous) {
      return jsonError('طلب الصيانة غير موجود', 404)
    }

    const data = await updateRowById<MaintenanceRequest>(
      'public.maintenance_requests',
      {
        status: body.status ?? previous.status,
        admin_reply: body.admin_reply ?? previous.admin_reply,
        notes: body.notes ?? previous.notes,
        updated_at: new Date().toISOString(),
        reply_at: body.admin_reply ? new Date().toISOString() : previous.reply_at,
      },
      ['status', 'admin_reply', 'notes', 'updated_at', 'reply_at'],
      body.id,
    )

    if (!data) {
      return jsonError('فشل تحديث طلب الصيانة', 500)
    }

    await logAdminActivity({
      action: 'update_maintenance_request',
      entityType: 'maintenance_request',
      entityId: body.id,
      oldData: previous as unknown as Record<string, unknown>,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(data)
  } catch (error) {
    return fail(error)
  }
}
