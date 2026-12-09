import { NextResponse } from 'next/server'
import { createLead } from '@/lib/supabase/queries'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import type { Lead } from '@/types/database'

export async function POST(request: Request) {
  const limited = rateLimit(request, 'leads', 10, 60_000)
  if (limited) return limited
  let body: Partial<Lead>
  try {
    body = (await request.json()) as Partial<Lead>
  } catch {
    // The original returned this exact English message for non-insert
    // failures (e.g. an unreadable request body).
    return jsonError('Internal server error', 500)
  }

  try {
    const data = await createLead({
      product_id: body.product_id || null,
      product_name: body.product_name || null,
      customer_name: body.customer_name || null,
      customer_phone: body.customer_phone || null,
      customer_message: body.customer_message || null,
      source: body.source || 'ask_boox',
    })

    if (!data) {
      return jsonError('فشل حفظ الطلب', 400)
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    // Insert failures are a generic 400 — the raw database message (table
    // / constraint names) must never reach the client.
    return fail(error, 400)
  }
}
