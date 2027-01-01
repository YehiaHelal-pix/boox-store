import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { isValidPhone } from '@/lib/products'
import { queryOne } from '@/lib/db'
import { insertRow, selectRows, updateRowById } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import { boundedText, isPlainRecord, validatedUploadedImageUrls } from '@/lib/public-request-validation'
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
    const payload: unknown = await request.json()
    if (!isPlainRecord(payload)) return jsonError('بيانات طلب الصيانة غير صالحة', 400)

    const customerName = boundedText(payload.customer_name, 120, { required: true })
    const customerPhone = boundedText(payload.customer_phone, 40, { required: true })
    const deviceModel = boundedText(payload.device_model, 160, { required: true })
    const issueDescription = boundedText(payload.issue_description, 2000, { required: true })
    const notes = payload.notes === undefined || payload.notes === null
      ? null
      : boundedText(payload.notes, 3000)
    const mediaUrls = validatedUploadedImageUrls(payload.media_urls, 'maintenance')

    if (!customerName) return jsonError('الاسم مطلوب أو أطول من المسموح', 400)
    if (!customerPhone || !isValidPhone(customerPhone)) {
      return jsonError('من فضلك أدخل رقم هاتف صحيح', 400)
    }
    if (!deviceModel) return jsonError('موديل الجهاز مطلوب أو غير صالح', 400)
    if (!issueDescription) return jsonError('وصف المشكلة مطلوب أو أطول من المسموح', 400)
    if (payload.notes !== undefined && payload.notes !== null && notes === null) {
      return jsonError('الملاحظات غير صالحة أو طويلة أكثر من اللازم', 400)
    }
    if (mediaUrls === null) return jsonError('قائمة الصور غير صالحة', 400)

    const data = await insertRow<MaintenanceRequest>(
      'public.maintenance_requests',
      {
        customer_name: customerName,
        customer_phone: customerPhone,
        device_model: deviceModel,
        issue_description: issueDescription,
        notes,
        media_urls: mediaUrls,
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
