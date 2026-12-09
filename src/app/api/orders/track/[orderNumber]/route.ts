import { NextRequest, NextResponse } from 'next/server'
import { fail, jsonError } from '@/lib/api-helpers'
import { getSiteConfig, getStringSetting } from '@/lib/support/queries'
import { getCustomerPaymentTracking } from '@/lib/supabase/queries'
import { rateLimit } from '@/lib/rate-limit'
import { isValidPhone, normalizePhone } from '@/lib/products'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ orderNumber: string }> }

export async function GET(request: NextRequest, { params }: RouteContext) {
  const limited = rateLimit(request, 'order-payment-track', 10, 60_000)
  if (limited) return limited
  try {
    const { orderNumber } = await params
    if (!/^BX-\d{4}$/.test(orderNumber)) return jsonError('رقم الطلب غير صحيح', 400)
    const phone = request.nextUrl.searchParams.get('phone')?.trim() ?? ''
    if (!isValidPhone(phone)) return jsonError('رقم الهاتف غير صحيح', 400)
    const order = await getCustomerPaymentTracking(orderNumber, normalizePhone(phone))
    if (!order) return jsonError('الطلب غير موجود', 404)

    let whatsappFollowUpUrl: string | null = null
    if (order.payment_status === 'rejected') {
      const config = await getSiteConfig()
      const phone = getStringSetting(config, 'whatsapp_number') ?? getStringSetting(config, 'whatsapp')
      if (phone) {
        const digits = phone.replace(/\D/g, '')
        if (digits) {
          const message = `مرحباً، أتابع إثبات الدفع للطلب ${order.order_number}. سبب الرفض: ${order.payment_rejection_reason ?? ''}`
          whatsappFollowUpUrl = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
        }
      }
    }
    return NextResponse.json({ ...order, whatsapp_follow_up_url: whatsappFollowUpUrl })
  } catch (error) {
    return fail(error)
  }
}
