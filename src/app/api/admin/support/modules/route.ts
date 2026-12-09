// GET /api/admin/support/modules — the admin control-center module
// registry (see src/lib/admin/modules.ts).
//
// The admin site renders its navigation from this endpoint instead of
// hardcoding sections: support is live today; installments, finance,
// inventory, purchases and sales are registered as planned and flip
// to live when each module is built. Admin session required.

import { NextResponse } from 'next/server'
import { runAdminSupport } from '@/lib/support/admin-guard'
import { ADMIN_MODULES } from '@/lib/admin/modules'

export const dynamic = 'force-dynamic'

export async function GET() {
  return runAdminSupport(async () => NextResponse.json(ADMIN_MODULES))
}
