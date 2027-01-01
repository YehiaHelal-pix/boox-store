// POST /api/admin/support/conversations/[id]/reply — an admin
// replies in a conversation, taking the thread over from the AI.
//
// The reply and transition to human handling are one transaction. A
// closed conversation cannot receive a late admin message.

import { NextRequest, NextResponse } from 'next/server'
import { logSupportAdminAction, readJsonBody, runAdminSupport } from '@/lib/support/admin-guard'
import {
  addAdminReplyToOpenConversation,
  getConversationById,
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
    const message = await addAdminReplyToOpenConversation({
      conversation_id: id,
      body: input.body,
      admin_id: access.user.id,
    })

    if (!message) {
      const conversation = await getConversationById(id)
      if (!conversation) return jsonError('المحادثة غير موجودة', 404)
      return jsonError('المحادثة مغلقة ولا يمكن إضافة رد جديد', 409)
    }

    await logSupportAdminAction({
      action: 'support.reply',
      entityId: id,
      newData: { body: input.body },
    })
    return NextResponse.json(message)
  })
}
