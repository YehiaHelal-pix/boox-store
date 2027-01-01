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
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'معرّف سجل النشاط غير صالح' }, { status: 400 })
  }
  if (request.nextUrl.searchParams.get('confirm') !== 'delete') {
    return NextResponse.json({ error: 'يلزم تأكيد حذف سجل النشاط' }, { status: 400 })
  }

  try {
    await deleteRowById('public.admin_activity_log', id)
    return NextResponse.json({ success: true })
  } catch (error) {
    return fail(error)
  }
}
