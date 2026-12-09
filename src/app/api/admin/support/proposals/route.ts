// GET /api/admin/support/proposals — phrasings the system did not
// understand, surfaced for the admin, most frequent first.
//
// Query: ?status=pending|approved|rejected, ?limit= (default 50),
// ?offset=. Approving one is POST /proposals/[id]/approve; rejecting
// is POST /proposals/[id]/reject. Nothing here ever teaches the
// system on its own — approval is the only way in.

import { NextRequest, NextResponse } from 'next/server'
import { runAdminSupport } from '@/lib/support/admin-guard'
import { listProposals } from '@/lib/support/queries'
import { parseEnumQueryParam, parsePagination } from '@/lib/support/validation'
import type { SupportProposalStatus } from '@/types/database'

export const dynamic = 'force-dynamic'

const STATUSES: readonly SupportProposalStatus[] = ['pending', 'approved', 'rejected']

export async function GET(request: NextRequest) {
  return runAdminSupport(async () => {
    const searchParams = request.nextUrl.searchParams
    const status = parseEnumQueryParam(searchParams.get('status'), STATUSES, 'status')
    const { limit, offset } = parsePagination(searchParams, 50)
    const rows = await listProposals(status ?? null, { limit, offset })
    return NextResponse.json(rows)
  })
}
