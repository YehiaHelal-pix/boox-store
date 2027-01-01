// POST /api/support/chat — create or continue a support conversation.
//
// Body: { conversation_id?, phone?, name?, message, language? }.
// A new conversation requires a phone (identity in this store is by
// phone, as everywhere else). Continuing one requires the same phone
// that opened it. The brain answers only while the conversation is
// active — once handed off or closed, the admin owns the thread and
// the customer only gets an acknowledgement.
//
// The route owns every write: customer message, system message,
// handoff row, status change, unmatched-phrase proposal. The brain
// itself is read-only and returns what to persist.

import { NextRequest, NextResponse } from 'next/server'
import { answer } from '@/lib/support/brain'
import { detectLanguage, normalizeDigits } from '@/lib/support/normalize'
import { isValidPhone, normalizePhone } from '@/lib/products'
import {
  beginCustomerSupportTurn,
  completeAssistantSupportTurn,
  createConversation,
  getConversationById,
  recordUnmatchedPhrase,
} from '@/lib/support/queries'
import {
  parseChatPost,
  ValidationError,
} from '@/lib/support/validation'
import { handoffReply } from '@/lib/support/guardrails'
import { readJsonBody } from '@/lib/support/admin-guard'
import { fail, jsonError } from '@/lib/api-helpers'
import { rateLimit } from '@/lib/rate-limit'
import type { SupportConversation } from '@/types/database'

export const dynamic = 'force-dynamic'

/** The phone as stored: digits normalized, then the repo's own normalizer. */
function normalizeStoredPhone(raw: string): string {
  return normalizePhone(normalizeDigits(raw))
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, 'support-chat', 20, 60_000)
  if (limited) return limited
  let body: unknown
  let input
  try {
    body = await readJsonBody(request)
    input = parseChatPost(body)
  } catch (error) {
    if (error instanceof ValidationError) return jsonError(error.message, 400)
    return fail(error)
  }

  try {
    let language = detectLanguage(input.message, input.language ?? 'ar')
    const phone = input.phone ? normalizeStoredPhone(input.phone) : null

    let conversation: SupportConversation | null = null

    if (input.conversationId) {
      conversation = await getConversationById(input.conversationId)
      if (!conversation) return jsonError('المحادثة غير موجودة', 404)
      // The conversation UUID is not an authentication factor. Every
      // continuation must prove possession of the phone value already
      // associated with this thread; omitting it must not bypass the check.
      if (phone === null || !isValidPhone(phone)) {
        return jsonError('رقم الهاتف مطلوب لمتابعة المحادثة', 400)
      }
      if (phone !== conversation.customer_phone) {
        return jsonError('رقم الهاتف لا يطابق صاحب المحادثة', 403)
      }
      if (conversation.status === 'closed') {
        return jsonError('المحادثة مغلقة', 409)
      }
    } else {
      if (phone === null || !isValidPhone(phone)) {
        return jsonError('رقم هاتف صحيح مطلوب لبدء المحادثة', 400)
      }
      conversation = await createConversation({
        customer_phone: phone,
        customer_name: input.name,
        language,
      })
      if (!conversation) return jsonError('تعذر إنشاء المحادثة', 500)
    }

    // Preserve the conversation language for numeric-only follow-ups.
    language = detectLanguage(input.message, input.language ?? conversation.language)

    // Insert the customer message while holding the conversation row lock.
    // The helper rechecks phone ownership and closed status to close the race
    // between the initial lookup and this write.
    const started = await beginCustomerSupportTurn({
      conversation_id: conversation.id,
      customer_phone: conversation.customer_phone,
      body: input.message.trim(),
      language,
      awaiting_admin_acknowledgement: handoffReply(language),
    })

    if (started.kind === 'not_found') return jsonError('المحادثة غير موجودة', 404)
    if (started.kind === 'phone_mismatch') {
      return jsonError('رقم الهاتف لا يطابق صاحب المحادثة', 403)
    }
    if (started.kind === 'closed') return jsonError('المحادثة مغلقة', 409)

    const activeConversation = started.conversation
    const conversationPhone = activeConversation.customer_phone

    // A handed-off thread belongs to the team. The acknowledgement and
    // customer message were committed together by beginCustomerSupportTurn.
    if (started.kind === 'handed_off') {
      const ack = handoffReply(language)
      return NextResponse.json({
        conversation_id: activeConversation.id,
        reply: ack,
        intent: null,
        action: 'awaiting_admin',
        handoff: true,
        handoff_reason: 'handed_off',
        phone: conversationPhone,
      })
    }

    const result = await answer(input.message, {
      conversationId: activeConversation.id,
      customerPhone: activeConversation.customer_phone,
      language,
      history: started.history,
    })

    // The assistant may have taken long enough for an employee to reply
    // or close the thread. Persist its answer only after a locked status
    // check; never overwrite a human takeover or reopen a closed thread.
    const completion = await completeAssistantSupportTurn({
      conversation_id: activeConversation.id,
      language,
      reply: result.reply,
      source: result.source,
      source_ref: result.sourceRef,
      handoff_reason: result.action === 'handoff' ? result.handoffReason : null,
      awaiting_admin_acknowledgement: handoffReply(language),
    })

    if (completion.kind === 'not_found') return jsonError('المحادثة غير موجودة', 404)
    if (completion.kind === 'closed') return jsonError('المحادثة مغلقة', 409)
    if (completion.kind === 'handed_off') {
      const ack = handoffReply(language)
      return NextResponse.json({
        conversation_id: activeConversation.id,
        reply: ack,
        intent: null,
        action: 'awaiting_admin',
        handoff: true,
        handoff_reason: 'handed_off',
        phone: conversationPhone,
      })
    }

    if (result.proposal !== null) {
      try {
        await recordUnmatchedPhrase({
          phrase: result.proposal.phrase,
          normalized_phrase: result.proposal.normalizedPhrase,
          conversation_id: activeConversation.id,
        })
      } catch (error) {
        // A proposal is telemetry, not the answer: log it and keep the
        // reply the customer already has. Never fail the chat over it.
        console.error(
          'Failed to record unmatched phrase:',
          error instanceof Error ? error.message : error,
        )
      }
    }

    return NextResponse.json({
      conversation_id: activeConversation.id,
      reply: result.reply,
      intent: result.intent,
      action: result.action,
      handoff: completion.status === 'handed_off',
      handoff_reason: completion.status === 'handed_off' ? result.handoffReason : null,
      phone: conversationPhone,
    })
  } catch (error) {
    return fail(error)
  }
}
