import { NextRequest, NextResponse } from 'next/server'
import { insertRow } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import type { CallbackRequest } from '@/types/database'

export const dynamic = 'force-dynamic'

// Public callback request (CallbackForm). The browser cannot use pg, so
// the form posts here instead of writing to the table directly.
export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'callbacks', 10, 60_000)
  if (limited) return limited
  try {
    const body = (await request.json()) as Partial<CallbackRequest>

    if (!body.customer_name?.trim()) {
      return jsonError('الاسم مطلوب', 400)
    }
    if (!body.customer_phone?.trim()) {
      return jsonError('رقم الهاتف مطلوب', 400)
    }

    const data = await insertRow<CallbackRequest>(
      'public.callback_requests',
      {
        customer_name: body.customer_name.trim(),
        customer_phone: body.customer_phone.trim(),
        product_id: body.product_id ?? null,
      },
      ['customer_name', 'customer_phone', 'product_id'],
    )

    if (!data) {
      return jsonError('فشل إرسال الطلب', 500)
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    return fail(error)
  }
}
