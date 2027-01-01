// POST /api/admin/support/conversations/[id]/close — an admin closes
// a conversation and resolves its open handoffs atomically.
//
// The data-layer operation serializes closure against concurrent admin
// replies. Repeated close requests return the already-closed conversation.

import { NextRequest, NextResponse } from 'next/server'
import { logSupportAdminAction, runAdminSupport } from '@/lib/support/admin-guard'
import {
  closeConversationAndResolveHandoffs,
} from '@/lib/support/queries'
import { jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  return runAdminSupport(async (access) => {
    const conversation = await closeConversationAndResolveHandoffs(id, access.user.id)
    if (!conversation) return jsonError('المحادثة غير موجودة', 404)

    await logSupportAdminAction({ action: 'support.close', entityId: id })
    return NextResponse.json(conversation)
  })
}
