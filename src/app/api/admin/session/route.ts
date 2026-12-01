import { NextResponse } from 'next/server'
import { getAdminAuthState } from '@/lib/auth/admin'
import { fail, jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const { user, isAdmin } = await getAdminAuthState()

    if (!user) {
      return jsonError('لازم تسجل دخول الأول', 401)
    }

    if (!isAdmin) {
      return jsonError('صلاحيات الأدمن مطلوبة', 403)
    }

    return NextResponse.json({
      id: user.id,
      email: user.email ?? null,
      isAdmin: true,
    })
  } catch (error) {
    return fail(error)
  }
}
