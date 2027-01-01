import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { logAdminActivity } from '@/lib/admin-activity'
import { isValidPhone, normalizeOrderRow, normalizePhone } from '@/lib/products'
import { getOrderWithProduct, listOrdersWithProduct } from '@/lib/supabase/queries'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import type { OrderStatus } from '@/types/database'
import {
  createOrderTransaction,
  OrderServiceError,
  updateOrderStatusTransaction,
} from '@/lib/orders'

export const dynamic = 'force-dynamic'

const VALID_ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']

export async function GET() {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const rows = await listOrdersWithProduct()
    return NextResponse.json(rows.map((row) => normalizeOrderRow(row)))
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'orders', 10, 60_000)
  if (limited) return limited

  try {
    const payload: unknown = await request.json()
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonError('بيانات الطلب غير صالحة', 400)
    }
    const body = payload as Record<string, unknown>
    const customerName = typeof body.customer_name === 'string' ? body.customer_name.trim() : ''
    const customerPhone = typeof body.customer_phone === 'string' ? body.customer_phone.trim() : ''
    const customerAddress = body.customer_address === null || body.customer_address === undefined
      ? null
      : typeof body.customer_address === 'string'
        ? body.customer_address.trim()
        : null
    const couponCode = body.coupon_code === null || body.coupon_code === undefined || body.coupon_code === ''
      ? null
      : typeof body.coupon_code === 'string'
        ? body.coupon_code.trim().toUpperCase()
        : null

    if (!customerName) return jsonError('الاسم مطلوب', 400)
    if (customerName.length > 120) return jsonError('الاسم طويل أكثر من اللازم', 400)
    if (!customerPhone || !isValidPhone(customerPhone)) {
      return jsonError('رقم الهاتف غير صحيح', 400)
    }
    if (body.customer_address !== undefined && body.customer_address !== null && typeof body.customer_address !== 'string') {
      return jsonError('العنوان غير صالح', 400)
    }
    if (typeof body.coupon_code !== 'string' && body.coupon_code !== undefined && body.coupon_code !== null) {
      return jsonError('كود الخصم غير صالح', 400)
    }
    if (typeof body.idempotency_key !== 'string') {
      return jsonError('تعذر التحقق من محاولة الطلب. أعد المحاولة.', 400)
    }

    const created = await createOrderTransaction({
      customer_name: customerName,
      customer_phone: normalizePhone(customerPhone),
      customer_address: customerAddress,
      items: body.items as Array<{ product_id: string; quantity: number }>,
      coupon_code: couponCode,
      idempotency_key: body.idempotency_key,
    })

    return NextResponse.json(
      {
        order_number: created.order_number,
        total_price: created.total_price,
        reused: created.reused,
      },
      { status: created.reused ? 200 : 201 },
    )
  } catch (error) {
    if (error instanceof OrderServiceError) {
      return jsonError(error.message, error.statusCode)
    }
    return fail(error)
  }
}

export async function PUT(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const payload: unknown = await request.json()
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonError('بيانات تحديث الطلب غير صالحة', 400)
    }
    const body = payload as Record<string, unknown>

    if (typeof body.id !== 'string' || !body.id.trim()) {
      return jsonError('رقم الطلب غير موجود', 400)
    }
    if (body.status !== undefined && (
      typeof body.status !== 'string' ||
      !VALID_ORDER_STATUSES.includes(body.status as OrderStatus)
    )) {
      return jsonError('حالة الطلب غير صحيحة', 400)
    }
    if (body.notes !== undefined && (typeof body.notes !== 'string' || body.notes.length > 3000)) {
      return jsonError('ملاحظات الطلب غير صالحة أو طويلة أكثر من اللازم', 400)
    }
    if (body.status === undefined && body.notes === undefined) {
      return jsonError('لا توجد بيانات لتحديثها', 400)
    }

    const result = await updateOrderStatusTransaction(
      body.id.trim(),
      body.status as OrderStatus | undefined,
      body.notes as string | undefined,
    )
    if (!result) return jsonError('الطلب غير موجود', 404)

    const updated = await getOrderWithProduct(body.id.trim())
    const normalized = normalizeOrderRow(updated ?? result.updated)

    await logAdminActivity({
      action: 'update_order',
      entityType: 'order',
      entityId: body.id.trim(),
      oldData: result.previous as unknown as Record<string, unknown>,
      newData: (updated ?? result.updated) as unknown as Record<string, unknown>,
    })

    return NextResponse.json(normalized)
  } catch (error) {
    if (error instanceof OrderServiceError) {
      return jsonError(error.message, error.statusCode)
    }
    return fail(error)
  }
}
