// GET /api/admin/support/conversations/[id] — one conversation with
// its messages for the admin inbox detail view.
//
// Query: ?limit= (default 50, max 100), ?before= (created_at cursor
// for older pages). Admin session required (see admin-guard.ts).

import { NextRequest, NextResponse } from 'next/server'
import { runAdminSupport } from '@/lib/support/admin-guard'
import { getConversationWithMessages } from '@/lib/support/queries'
import { parsePagination } from '@/lib/support/validation'
import { jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  return runAdminSupport(async () => {
    const searchParams = request.nextUrl.searchParams
    const { limit } = parsePagination(searchParams, 50)
    const before = searchParams.get('before') ?? undefined
    const conversation = await getConversationWithMessages(id, { limit, before })
    if (!conversation) return jsonError('المحادثة غير موجودة', 404)
    return NextResponse.json(conversation)
  })
}
