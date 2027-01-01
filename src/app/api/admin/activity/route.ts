import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { query } from '@/lib/db'
import { selectRows } from '@/lib/sql-helpers'
import { fail, jsonError } from '@/lib/api-helpers'
import type { AdminActivityLog } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) {
    return access.response
  }

  try {
    const rows = await selectRows<AdminActivityLog>('public.admin_activity_log', {
      orderBy: 'performed_at DESC',
      limit: 50,
    })
    return NextResponse.json(rows)
  } catch (error) {
    return fail(error)
  }
}

export async function DELETE(request: NextRequest) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  // Bulk deletion is intentionally gated by an explicit confirmation token.
  if (request.nextUrl.searchParams.get('confirm') !== 'clear-all') {
    return jsonError('يلزم تأكيد صريح لمسح سجل النشاط بالكامل', 400)
  }

  try {
    await query('DELETE FROM public.admin_activity_log')
    return NextResponse.json({ success: true })
  } catch (error) {
    return fail(error)
  }
}
