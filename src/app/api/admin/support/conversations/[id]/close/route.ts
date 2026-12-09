// POST /api/admin/support/conversations/[id]/close — an admin closes
// a conversation. Closes the thread and resolves every open handoff
// on it (naming the admin who closed it when none was assigned).

import { NextRequest, NextResponse } from 'next/server'
import { logSupportAdminAction, runAdminSupport } from '@/lib/support/admin-guard'
import {
  getConversationById,
  resolveOpenHandoffs,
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
    if (conversation.status === 'closed') {
      return NextResponse.json(conversation)
    }

    await resolveOpenHandoffs(id, access.user.id)
    const updated = await updateConversationStatus(id, 'closed')
    await logSupportAdminAction({ action: 'support.close', entityId: id })
    return NextResponse.json(updated)
  })
}
