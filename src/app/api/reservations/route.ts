import { NextRequest, NextResponse } from 'next/server'
import { insertRow } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import type { Reservation } from '@/types/database'

export const dynamic = 'force-dynamic'

// Public pickup reservation (ReserveForm). The browser cannot use pg, so
// the form posts here instead of writing to the table directly.
export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'reservations', 10, 60_000)
  if (limited) return limited
  try {
    const body = (await request.json()) as Partial<Reservation>

    if (!body.customer_name?.trim()) {
      return jsonError('الاسم مطلوب', 400)
    }
    if (!body.customer_phone?.trim()) {
      return jsonError('رقم الهاتف مطلوب', 400)
    }
    if (!body.pickup_date) {
      return jsonError('اختار تاريخ الاستلام', 400)
    }
    if (!body.pickup_time) {
      return jsonError('اختار وقت الاستلام', 400)
    }

    const data = await insertRow<Reservation>(
      'public.reservations',
      {
        customer_name: body.customer_name.trim(),
        customer_phone: body.customer_phone.trim(),
        product_id: body.product_id ?? null,
        pickup_date: body.pickup_date,
        pickup_time: body.pickup_time,
      },
      ['customer_name', 'customer_phone', 'product_id', 'pickup_date', 'pickup_time'],
    )

    if (!data) {
      return jsonError('فشل إرسال الحجز', 500)
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    return fail(error)
  }
}
