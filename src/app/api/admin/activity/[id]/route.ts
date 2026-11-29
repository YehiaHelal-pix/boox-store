import { NextRequest, NextResponse } from 'next/server'
import { requireAdminApiAccess } from '@/lib/auth/admin'
import { deleteRowById } from '@/lib/sql-helpers'
import { fail } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await requireAdminApiAccess()
  if ('response' in access) return access.response

  const { id } = await params

  try {
    await deleteRowById('public.admin_activity_log', id)
    return NextResponse.json({ success: true })
  } catch (error) {
    return fail(error)
  }
}
