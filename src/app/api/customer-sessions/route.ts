import { NextRequest, NextResponse } from 'next/server'
import { queryOne } from '@/lib/db'
import { fail, jsonError } from '@/lib/api-helpers'
import type { CustomerSession } from '@/types/database'

export const dynamic = 'force-dynamic'

// Guest-session sync (useCustomer). The browser cannot use pg, so the hook
// posts here instead of upserting the table directly.
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      session_id?: string
      name?: string | null
      phone?: string | null
      viewed_products?: string[]
      favorite_ids?: string[]
    }

    if (!body.session_id) {
      return jsonError('رقم الجلسة غير موجود', 400)
    }

    const data = await queryOne<CustomerSession>(
      `INSERT INTO public.customer_sessions
         (session_id, name, phone, viewed_products, favorite_ids, last_seen)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (session_id) DO UPDATE SET
         name = EXCLUDED.name,
         phone = EXCLUDED.phone,
         viewed_products = EXCLUDED.viewed_products,
         favorite_ids = EXCLUDED.favorite_ids,
         last_seen = EXCLUDED.last_seen
       RETURNING *`,
      [
        body.session_id,
        body.name ?? null,
        body.phone ?? null,
        body.viewed_products ?? [],
        body.favorite_ids ?? [],
      ],
    )

    return NextResponse.json(data ?? { ok: true })
  } catch (error) {
    return fail(error)
  }
}
