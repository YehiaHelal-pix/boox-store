import { NextRequest, NextResponse } from 'next/server'
import { fail, jsonError } from '@/lib/api-helpers'
import { submitOrderPaymentProof } from '@/lib/supabase/queries'
import { rateLimit } from '@/lib/rate-limit'
import { isValidPhone, normalizePhone } from '@/lib/products'
import { isOwnBlobUrl } from '@/lib/object-storage'
import { getSiteConfig, getStringSetting } from '@/lib/support/queries'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ orderNumber: string }> }

export async function POST(request: NextRequest, { params }: RouteContext) {
  const limited = rateLimit(request, 'order-payment-proof', 5, 60_000)
  if (limited) return limited

  try {
    const { orderNumber } = await params
    if (!/^BX-\d{4}$/.test(orderNumber)) return jsonError('رقم الطلب غير صحيح', 400)

    const payload: unknown = await request.json()
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      return jsonError('بيانات الدفع غير صالحة', 400)
    }
    const body = payload as Record<string, unknown>
    const phone = typeof body.customer_phone === 'string' ? body.customer_phone.trim() : ''
    if (!isValidPhone(phone)) return jsonError('رقم الهاتف غير صحيح', 400)
    const paymentMethod = body.payment_method === 'vodafone_cash' || body.payment_method === 'instapay' ? body.payment_method : null
    if (!paymentMethod) return jsonError('اختر وسيلة الدفع الصحيحة', 400)

    const config = await getSiteConfig()
    const methodNumber = paymentMethod === 'vodafone_cash'
      ? getStringSetting(config, 'vodafone_cash_number') ?? getStringSetting(config, 'payment_number')
      : getStringSetting(config, 'instapay_address') ?? getStringSetting(config, 'payment_number')
    const enabledValue = paymentMethod === 'vodafone_cash' ? config.vodafone_cash_enabled : config.instapay_enabled
    if (!methodNumber || enabledValue === false) return jsonError('وسيلة الدفع المحددة غير متاحة حالياً', 409)

    const transactionReference = typeof body.transaction_reference === 'string'
      ? body.transaction_reference.trim()
      : ''
    const receiptUrl = typeof body.receipt_url === 'string' ? body.receipt_url.trim() : ''
    if (!transactionReference || transactionReference.length > 160) {
      return jsonError('رقم العملية مطلوب ويجب ألا يتجاوز 160 حرفاً', 400)
    }
    let parsedUrl: URL
    try {
      parsedUrl = new URL(receiptUrl)
    } catch {
      return jsonError('رابط صورة الإثبات غير صالح', 400)
    }
    if (parsedUrl.protocol !== 'https:' || parsedUrl.username || parsedUrl.password || parsedUrl.pathname.startsWith('/images/') || !isOwnBlobUrl(parsedUrl.toString())) {
      return jsonError('يجب رفع صورة الإثبات إلى تخزين المتجر وإرسال رابطها', 400)
    }

    const order = await submitOrderPaymentProof(orderNumber, normalizePhone(phone), paymentMethod, transactionReference, parsedUrl.toString())
    if (!order) return jsonError('الطلب غير موجود أو لا يمكن إرسال إثبات جديد لحالته الحالية', 409)
    return NextResponse.json({
      order_number: order.order_number,
      payment_status: order.payment_status,
      message: 'تم حفظ إثبات التحويل وإرساله للمراجعة. الطلب غير مؤكد حتى تراجعه الإدارة.',
    }, { status: 200 })
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      return jsonError('رقم العملية مستخدم بالفعل في إثبات تحويل آخر', 409)
    }
    return fail(error)
  }
}
