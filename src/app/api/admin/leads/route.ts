import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { query, queryOne } from '@/lib/db'
import { fail, jsonError } from '@/lib/api-helpers'
import type { Lead } from '@/types/database'

export const dynamic = 'force-dynamic'

const LEAD_STATUSES = ['new', 'contacted', 'deal_done', 'no_deal', 'follow_up'] as const

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  const pageRaw = Number(request.nextUrl.searchParams.get('page') ?? '1')
  const pageSizeRaw = Number(request.nextUrl.searchParams.get('pageSize') ?? '20')
  const page = Number.isSafeInteger(pageRaw) ? Math.min(1_000_000, Math.max(1, pageRaw)) : 1
  const pageSize = Number.isSafeInteger(pageSizeRaw) ? Math.min(50, Math.max(10, pageSizeRaw)) : 20
  const search = (request.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 100)
  const status = request.nextUrl.searchParams.get('status') ?? ''

  if (status && !LEAD_STATUSES.includes(status as typeof LEAD_STATUSES[number])) {
    return jsonError('حالة الطلب غير صالحة.', 400)
  }

  const conditions: string[] = []
  const values: unknown[] = []

  if (status) {
    values.push(status)
    conditions.push(`status = $${values.length}`)
  }
  if (search) {
    values.push(`%${search}%`)
    const parameter = `$${values.length}`
    conditions.push(`(customer_name ILIKE ${parameter} OR customer_phone ILIKE ${parameter} OR product_name ILIKE ${parameter} OR customer_message ILIKE ${parameter})`)
  }

  const whereSql = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : ''

  try {
    const totalRow = await queryOne<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM public.leads${whereSql}`,
      values,
    )
    const total = Number(totalRow?.total ?? 0)
    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const safePage = Math.min(page, totalPages)
    const offset = (safePage - 1) * pageSize
    const rows = await query<Lead>(
      `SELECT id, product_id, product_name, customer_name, customer_phone, customer_message, source, status, admin_notes, created_at
         FROM public.leads${whereSql}
        ORDER BY created_at DESC, id DESC
        LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, pageSize, offset],
    )

    return NextResponse.json(
      { items: rows, total, page: safePage, pageSize, totalPages },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    return fail(error)
  }
}
