import { NextRequest, NextResponse } from 'next/server'
import { get } from '@vercel/blob'
import { logAdminActivity } from '@/lib/admin-activity'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { fail, jsonError } from '@/lib/api-helpers'
import { getOrderWithProduct, reviewOrderPayment } from '@/lib/supabase/queries'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

/** Authenticated receipt stream for the separate admin dashboard review UI. */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response
  try {
    const { id } = await params
    const order = await getOrderWithProduct(id)
    const receiptUrl = order?.payment_receipt_url
    if (!receiptUrl || !process.env.BLOB_READ_WRITE_TOKEN) {
      return jsonError('صورة إثبات الدفع غير متاحة', 404)
    }
    const result = await get(receiptUrl, { access: 'private' })
    if (!result || result.statusCode !== 200 || !result.stream) {
      return jsonError('صورة إثبات الدفع غير موجودة', 404)
    }
    const allowedContentTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedContentTypes.includes(result.blob.contentType)) {
      return jsonError('نوع صورة إثبات الدفع غير مدعوم', 415)
    }
    return new NextResponse(result.stream, {
      headers: {
        'Content-Type': result.blob.contentType,
        'Content-Disposition': 'attachment',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  try {
    const { id } = await params
    const payload: unknown = await request.json()
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonError('بيانات مراجعة الدفع غير صالحة', 400)
    }
    const body = payload as Record<string, unknown>
    if (body.decision !== 'verified' && body.decision !== 'rejected') {
      return jsonError('قرار مراجعة الدفع غير صحيح', 400)
    }
    const rejectionReason = typeof body.rejection_reason === 'string' ? body.rejection_reason.trim() : ''
    if (body.decision === 'rejected' && (!rejectionReason || rejectionReason.length > 1000)) {
      return jsonError('سبب الرفض مطلوب ويجب ألا يتجاوز 1000 حرف', 400)
    }

    const updated = await reviewOrderPayment(
      id,
      body.decision,
      access.user.id,
      body.decision === 'rejected' ? rejectionReason : null,
    )
    if (!updated) return jsonError('الطلب غير موجود أو لا ينتظر مراجعة إثبات الدفع', 409)
    await logAdminActivity({
      action: body.decision === 'verified' ? 'verify_order_payment' : 'reject_order_payment',
      entityType: 'order',
      entityId: id,
      newData: updated as unknown as Record<string, unknown>,
    })
    return NextResponse.json(updated)
  } catch (error) {
    return fail(error)
  }
}
