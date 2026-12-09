// POST /api/admin/support/conversations/[id]/takeover — an admin
// takes a conversation over from the AI.
//
// Creates a handoff row naming the admin (reason 'admin_takeover')
// and moves the conversation to 'handed_off'. Idempotent: when an
// open handoff already exists, it is returned instead of a duplicate.

import { NextRequest, NextResponse } from 'next/server'
import { logSupportAdminAction, runAdminSupport } from '@/lib/support/admin-guard'
import {
  createHandoff,
  getConversationById,
  getOpenHandoff,
  updateConversationStatus,
} from '@/lib/support/queries'
import { jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  return runAdminSupport(async (access) => {
    const conversation = await getConversationById(id)
    if (!conversation) return jsonError('المحادثة غير موجودة', 404)
    if (conversation.status === 'closed') return jsonError('المحادثة مغلقة', 409)

    const existing = await getOpenHandoff(id)
    if (existing) {
      return NextResponse.json({ conversation, handoff: existing })
    }

    const handoff = await createHandoff({
      conversation_id: id,
      reason: 'admin_takeover',
      admin_id: access.user.id,
    })
    if (!handoff) return jsonError('تعذر تسجيل الاستلام', 500)

    const updated = await updateConversationStatus(id, 'handed_off')
    await logSupportAdminAction({
      action: 'support.takeover',
      entityId: id,
      newData: { admin_id: access.user.id },
    })
    return NextResponse.json({ conversation: updated, handoff })
  })
}
