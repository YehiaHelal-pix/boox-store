import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { isValidPhone } from '@/lib/products'
import { queryOne } from '@/lib/db'
import { insertRow, selectRows, updateRowById } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import { boundedText, isPlainRecord, validatedUploadedImageUrls } from '@/lib/public-request-validation'
import type { TradeRequest } from '@/types/database'

export const dynamic = 'force-dynamic'

const TRADE_WRITE_COLUMNS = [
  'customer_name',
  'customer_phone',
  'device_model',
  'device_condition',
  'battery_health',
  'desired_model',
  'tax_exempt',
  'has_warranty',
  'notes',
  'media_urls',
] as const

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const rows = await selectRows<TradeRequest>('public.trade_requests', {
      orderBy: 'created_at DESC',
    })
    return NextResponse.json(rows)
  } catch (error) {
    return fail(error)
  }
}

// Public trade-in submission (TradeForm + the services page).
export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'trade', 10, 60_000)
  if (limited) return limited
  try {
    const payload: unknown = await request.json()
    if (!isPlainRecord(payload)) return jsonError('بيانات طلب الاستبدال غير صالحة', 400)

    const customerName = boundedText(payload.customer_name, 120, { required: true })
    const customerPhone = boundedText(payload.customer_phone, 40, { required: true })
    const deviceModel = boundedText(payload.device_model, 180, { required: true })
    const deviceCondition = boundedText(payload.device_condition, 120, { required: true })
    const desiredModel = payload.desired_model === undefined || payload.desired_model === null
      ? null
      : boundedText(payload.desired_model, 180)
    const notes = payload.notes === undefined || payload.notes === null
      ? null
      : boundedText(payload.notes, 3000)
    const batteryHealth = payload.battery_health === undefined || payload.battery_health === null
      ? null
      : typeof payload.battery_health === 'number' && Number.isFinite(payload.battery_health) &&
          payload.battery_health >= 0 && payload.battery_health <= 100
        ? payload.battery_health
        : Number.NaN
    const taxExempt = payload.tax_exempt === undefined ? false : payload.tax_exempt
    const hasWarranty = payload.has_warranty === undefined ? false : payload.has_warranty
    const mediaUrls = validatedUploadedImageUrls(payload.media_urls, 'trade')

    if (!customerName) return jsonError('الاسم مطلوب أو أطول من المسموح', 400)
    if (!customerPhone || !isValidPhone(customerPhone)) {
      return jsonError('من فضلك أدخل رقم هاتف صحيح', 400)
    }
    if (!deviceModel) return jsonError('موديل الجهاز مطلوب أو غير صالح', 400)
    if (!deviceCondition) return jsonError('حالة الجهاز مطلوبة أو غير صالحة', 400)
    if (payload.desired_model !== undefined && payload.desired_model !== null && desiredModel === null) {
      return jsonError('الموديل المطلوب غير صالح', 400)
    }
    if (payload.notes !== undefined && payload.notes !== null && notes === null) {
      return jsonError('الملاحظات غير صالحة أو طويلة أكثر من اللازم', 400)
    }
    if (Number.isNaN(batteryHealth)) return jsonError('صحة البطارية يجب أن تكون بين 0 و100', 400)
    if (typeof taxExempt !== 'boolean' || typeof hasWarranty !== 'boolean') {
      return jsonError('بيانات الضمان أو الإعفاء الضريبي غير صالحة', 400)
    }
    if (mediaUrls === null) return jsonError('قائمة الصور غير صالحة', 400)

    const data = await insertRow<TradeRequest>(
      'public.trade_requests',
      {
        customer_name: customerName,
        customer_phone: customerPhone,
        device_model: deviceModel,
        device_condition: deviceCondition,
        battery_health: batteryHealth,
        desired_model: desiredModel,
        tax_exempt: taxExempt,
        has_warranty: hasWarranty,
        notes,
        media_urls: mediaUrls,
      },
      TRADE_WRITE_COLUMNS,
    )

    if (!data) {
      return jsonError('فشل إرسال طلب الاستبدال', 500)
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
      status?: TradeRequest['status']
      admin_reply?: string
      notes?: string
      offered_price?: number
    }

    if (!body.id) {
      return jsonError('رقم الطلب غير موجود', 400)
    }

    const previous = await queryOne<TradeRequest>(
      `SELECT * FROM public.trade_requests WHERE id = $1`,
      [body.id],
    )

    if (!previous) {
      return jsonError('طلب الاستبدال غير موجود', 404)
    }

    const data = await updateRowById<TradeRequest>(
      'public.trade_requests',
      {
        status: body.status ?? previous.status,
        admin_reply: body.admin_reply ?? previous.admin_reply,
        notes: body.notes ?? previous.notes,
        offered_price: body.offered_price ?? previous.offered_price,
        updated_at: new Date().toISOString(),
        reply_at: body.admin_reply ? new Date().toISOString() : previous.reply_at,
      },
      ['status', 'admin_reply', 'notes', 'offered_price', 'updated_at', 'reply_at'],
      body.id,
    )

    if (!data) {
      return jsonError('فشل تحديث طلب الاستبدال', 500)
    }

    await logAdminActivity({
      action: 'update_trade_request',
      entityType: 'trade_request',
      entityId: body.id,
      oldData: previous as unknown as Record<string, unknown>,
      newData: data as unknown as Record<string, unknown>,
    })

    return NextResponse.json(data)
  } catch (error) {
    return fail(error)
  }
}
