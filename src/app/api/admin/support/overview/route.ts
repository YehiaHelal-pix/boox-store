// GET /api/admin/support/overview — private, aggregate-only support metrics.
// This endpoint belongs to the separate admin application; it is not a
// customer-facing route and never returns conversation or customer PII.

import { NextResponse } from 'next/server'
import { runAdminSupport } from '@/lib/support/admin-guard'
import { getSupportOverview } from '@/lib/support/queries'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  return runAdminSupport(async () => {
    const overview = await getSupportOverview()
    return NextResponse.json(overview, {
      headers: {
        'Cache-Control': 'private, no-store, max-age=0',
      },
    })
  })
}
