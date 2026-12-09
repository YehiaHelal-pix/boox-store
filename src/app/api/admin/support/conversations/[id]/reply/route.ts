// POST /api/admin/support/conversations/[id]/reply — an admin
// replies in a conversation, taking the thread over from the AI.
//
// The reply is stored as role 'admin', source 'admin', and the
// conversation moves to 'handed_off' (the admin is handling it).
// A closed conversation cannot be replied to.

import { NextRequest, NextResponse } from 'next/server'
import { logSupportAdminAction, readJsonBody, runAdminSupport } from '@/lib/support/admin-guard'
import {
  addMessage,
  getConversationById,
  updateConversationStatus,
} from '@/lib/support/queries'
import { parseAdminReply } from '@/lib/support/validation'
import { jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  return runAdminSupport(async (access) => {
    const input = parseAdminReply(await readJsonBody(request))

    const conversation = await getConversationById(id)
    if (!conversation) return jsonError('المحادثة غير موجودة', 404)
    if (conversation.status === 'closed') return jsonError('المحادثة مغلقة', 409)

    const message = await addMessage({
      conversation_id: id,
      role: 'admin',
      body: input.body,
      source: 'admin',
      source_ref: access.user.id,
    })
    if (!message) return jsonError('تعذر حفظ الرد', 500)

    await updateConversationStatus(id, 'handed_off')
    await logSupportAdminAction({
      action: 'support.reply',
      entityId: id,
      newData: { body: input.body },
    })
    return NextResponse.json(message)
  })
}
