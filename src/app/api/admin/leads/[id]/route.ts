import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { updateRowById } from '@/lib/sql-helpers'
import { LEAD_WRITE_COLUMNS } from '@/lib/supabase/queries'
import { errorMessage, jsonError } from '@/lib/api-helpers'
import type { Lead } from '@/types/database'

export const dynamic = 'force-dynamic'

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return jsonError('Internal Server Error', 500)
  }

  try {
    // The original updated with the raw body and failed inside .single()
    // when the id did not exist; that surfaced as a 500. Keep the status.
    const data = await updateRowById<Lead>('public.leads', body, LEAD_WRITE_COLUMNS, id)

    if (!data) {
      return jsonError('الطلب غير موجود', 500)
    }

    return NextResponse.json(data)
  } catch (error) {
    return jsonError(errorMessage(error), 500)
  }
}
