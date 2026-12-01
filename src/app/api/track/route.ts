import { NextRequest, NextResponse } from 'next/server'
import { selectRows } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import type { MaintenanceRequest, TradeRequest } from '@/types/database'

export const dynamic = 'force-dynamic'

// Public request tracking (TrackingSection): a customer's trade-in or
// maintenance requests, looked up by phone. Replaces the old live
// Supabase Realtime subscription with a plain fetch — the section polls
// this endpoint instead.
//
// NOTE: the tracking UI reads `issue` and `device_type` on maintenance
// rows, but those columns do not exist — the schema has
// `issue_description` / `device_model`. They are mapped here, because the
// old direct-table query returned rows without them and maintenance
// tracking was effectively broken.
export async function GET(request: NextRequest) {
  try {
    const type = request.nextUrl.searchParams.get('type')
    const phone = request.nextUrl.searchParams.get('phone')?.trim()

    if (type !== 'trade' && type !== 'maintenance') {
      return jsonError('نوع الطلب غير صحيح', 400)
    }
    if (!phone) {
      return jsonError('رقم الهاتف مطلوب', 400)
    }

    if (type === 'trade') {
      const rows = await selectRows<TradeRequest>('public.trade_requests', {
        where: 'customer_phone = $1',
        values: [phone],
        orderBy: 'created_at DESC',
      })
      return NextResponse.json(rows)
    }

    const rows = await selectRows<MaintenanceRequest>('public.maintenance_requests', {
      where: 'customer_phone = $1',
      values: [phone],
      orderBy: 'created_at DESC',
    })
    return NextResponse.json(
      rows.map((row) => ({
        ...row,
        issue: row.issue_description,
        device_type: row.device_model,
      })),
    )
  } catch (error) {
    return fail(error)
  }
}
