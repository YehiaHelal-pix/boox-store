import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { normalizeDashboardStats } from '@/lib/products'
import { queryOne } from '@/lib/db'
import { fail } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

// Live counts from the real tables. The old single-row dashboard_stats
// table was seeded once with zeros and never updated, so the owner
// panel showed 0 products while the storefront had 47.
export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const data = await queryOne<Record<string, unknown>>(
      `SELECT
         (SELECT count(*) FROM public.products) AS total_products,
         (SELECT count(*) FROM public.products
           WHERE is_available IS NOT FALSE AND is_visible IS NOT FALSE) AS active_products,
         (SELECT count(*) FROM public.orders) AS total_orders,
         (SELECT count(*) FROM public.orders
           WHERE status = 'pending') AS pending_orders,
         (SELECT count(*) FROM public.orders
           WHERE status = 'delivered') AS completed_orders`,
    )

    return NextResponse.json(normalizeDashboardStats(data ?? {}))
  } catch (error) {
    return fail(error)
  }
}
