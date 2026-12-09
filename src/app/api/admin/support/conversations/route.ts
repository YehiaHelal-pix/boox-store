// GET /api/admin/support/conversations — the support inbox.
//
// Query: ?status=active|handed_off|closed, ?limit= (default 50),
// ?offset=. Newest activity first, each row with its message count
// and open handoff. Admin session required (see admin-guard.ts).

import { NextRequest, NextResponse } from 'next/server'
import { runAdminSupport } from '@/lib/support/admin-guard'
import { listConversationsForAdmin } from '@/lib/support/queries'
import { parseEnumQueryParam, parsePagination } from '@/lib/support/validation'
import type { SupportConversationStatus } from '@/types/database'

export const dynamic = 'force-dynamic'

const STATUSES: readonly SupportConversationStatus[] = ['active', 'handed_off', 'closed']

export async function GET(request: NextRequest) {
  return runAdminSupport(async () => {
    const searchParams = request.nextUrl.searchParams
    const status = parseEnumQueryParam(searchParams.get('status'), STATUSES, 'status')
    const { limit, offset } = parsePagination(searchParams, 50)
    const rows = await listConversationsForAdmin({ status, limit, offset })
    return NextResponse.json(rows)
  })
}
