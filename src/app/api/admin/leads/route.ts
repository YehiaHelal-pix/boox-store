import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { selectRows } from '@/lib/sql-helpers'
import { errorMessage, jsonError } from '@/lib/api-helpers'
import type { Lead } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  try {
    const rows = await selectRows<Lead>('public.leads', {
      orderBy: 'created_at DESC',
    })
    return NextResponse.json(rows)
  } catch (error) {
    return jsonError(errorMessage(error), 500)
  }
}
