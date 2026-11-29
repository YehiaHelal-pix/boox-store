import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { normalizeDashboardStats } from '@/lib/products'
import { queryOne } from '@/lib/db'
import { fail, jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const data = await queryOne<Record<string, unknown>>(
      `SELECT * FROM public.dashboard_stats WHERE id = 1`,
    )

    if (!data) {
      return jsonError('إحصائيات اللوحة غير موجودة', 500)
    }

    return NextResponse.json(normalizeDashboardStats(data))
  } catch (error) {
    return fail(error)
  }
}
