// POST /api/admin/support/proposals/[id]/approve — the admin approves
// a proposed learning: the intent + trigger phrases + answer the admin
// wrote become a knowledge row, and the proposal is marked approved.
//
// The two writes happen in one transaction (see approveProposal): a
// knowledge row never exists without its proposal being marked, and
// vice versa. The new knowledge takes effect in the next answer.

import { NextRequest, NextResponse } from 'next/server'
import { logSupportAdminAction, readJsonBody, runAdminSupport } from '@/lib/support/admin-guard'
import { approveProposal, getProposalById } from '@/lib/support/queries'
import { parseProposalApprove } from '@/lib/support/validation'
import { jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  return runAdminSupport(async (access) => {
    const input = parseProposalApprove(await readJsonBody(request))

    const proposal = await getProposalById(id)
    if (!proposal) return jsonError('الاقتراح غير موجود', 404)
    if (proposal.status !== 'pending') {
      return jsonError('الاقتراح تم البت فيه من قبل', 409)
    }

    const result = await approveProposal({
      proposal_id: id,
      intent: input.intent,
      trigger_phrases: input.triggerPhrases,
      answer_template: input.answerTemplate,
      admin_id: access.user.id,
    })
    await logSupportAdminAction({
      action: 'support.proposal.approve',
      entityId: id,
      newData: { intent: input.intent, knowledge_id: result.knowledge.id },
    })
    return NextResponse.json(result)
  })
}
