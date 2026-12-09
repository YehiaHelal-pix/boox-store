// POST /api/admin/support/proposals/[id]/reject — the admin rejects a
// proposed learning. The phrase stays recorded (rejected) so the same
// wording is not surfaced again as a fresh proposal, but it never
// becomes knowledge.

import { NextRequest, NextResponse } from 'next/server'
import { logSupportAdminAction, runAdminSupport } from '@/lib/support/admin-guard'
import { getProposalById, rejectProposal } from '@/lib/support/queries'
import { jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  return runAdminSupport(async (access) => {
    const proposal = await getProposalById(id)
    if (!proposal) return jsonError('الاقتراح غير موجود', 404)
    if (proposal.status !== 'pending') {
      return jsonError('الاقتراح تم البت فيه من قبل', 409)
    }

    const rejected = await rejectProposal(id, access.user.id)
    if (!rejected) return jsonError('تعذر رفض الاقتراح', 500)
    await logSupportAdminAction({ action: 'support.proposal.reject', entityId: id })
    return NextResponse.json(rejected)
  })
}
