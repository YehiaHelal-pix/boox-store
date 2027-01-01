// GET /api/support/chat/[id] — conversation history for its owner.
//
// Query: ?phone= (required — the phone that opened the conversation),
// ?limit= (default 50, max 100), ?before= (created_at cursor for
// older pages). The phone check is the only authorization a customer
// conversation has: a conversation id alone opens nothing.

import { NextRequest, NextResponse } from 'next/server'
import { getConversationWithMessages } from '@/lib/support/queries'
import { normalizeDigits } from '@/lib/support/normalize'
import { isValidPhone, normalizePhone } from '@/lib/products'
import { isConversationId, parsePagination } from '@/lib/support/validation'
import { fail, jsonError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const searchParams = request.nextUrl.searchParams

  const rawPhone = searchParams.get('phone')?.trim()
  if (!rawPhone) {
    return jsonError('رقم الهاتف مطلوب', 400)
  }
  if (!isConversationId(id)) {
    return jsonError('معرف المحادثة غير صالح', 400)
  }
  const phone = normalizePhone(normalizeDigits(rawPhone))
  if (!isValidPhone(phone)) {
    return jsonError('رقم هاتف صحيح مطلوب', 400)
  }
  const { limit } = parsePagination(searchParams, 50)
  const before = searchParams.get('before') ?? undefined

  try {
    const conversation = await getConversationWithMessages(id, { limit, before })
    if (!conversation) return jsonError('المحادثة غير موجودة', 404)
    if (conversation.customer_phone !== phone) {
      return jsonError('رقم الهاتف لا يطابق صاحب المحادثة', 403)
    }
    return NextResponse.json(conversation)
  } catch (error) {
    return fail(error)
  }
}
