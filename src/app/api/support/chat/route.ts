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
  addMessage,
  createConversation,
  createHandoff,
  getConversationById,
  listMessagePage,
  recordUnmatchedPhrase,
  updateConversationStatus,
  CONVERSATION_WRITE_COLUMNS,
} from '@/lib/support/queries'
import { updateRowById } from '@/lib/sql-helpers'
import {
  parseChatPost,
  ValidationError,
} from '@/lib/support/validation'
import { degradedReply, handoffReply } from '@/lib/support/guardrails'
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

  // Format + phone are verified BEFORE any conversation lookup and
  // outside the degraded-mode catch: a malformed conversation_id or
  // a missing/invalid phone is a 400, never a degraded 200 that
  // skipped verification because persistence failed.
  const phone = input.phone ? normalizeStoredPhone(input.phone) : null
  if (phone === null || !isValidPhone(phone)) {
    return jsonError(
      input.conversationId
        ? 'رقم الهاتف مطلوب لمتابعة المحادثة'
        : 'رقم هاتف صحيح مطلوب لبدء المحادثة',
      400,
    )
  }

  try {
    let language = detectLanguage(input.message, input.language ?? 'ar')

    let conversation: SupportConversation | null = null

    if (input.conversationId) {
      conversation = await getConversationById(input.conversationId)
      if (!conversation) return jsonError('المحادثة غير موجودة', 404)
      // The conversation UUID is not an authentication factor. Every
      // continuation must prove possession of the phone value already
      // associated with this thread; omitting it must not bypass the check.
      if (phone !== conversation.customer_phone) {
        return jsonError('رقم الهاتف لا يطابق صاحب المحادثة', 403)
      }
      if (conversation.status === 'closed') {
        return jsonError('المحادثة مغلقة', 409)
      }
    } else {
      conversation = await createConversation({
        customer_phone: phone,
        customer_name: input.name,
        language,
      })
      if (!conversation) return jsonError('تعذر إنشاء المحادثة', 500)
    }

    // Preserve the conversation language for numeric-only follow-ups such
    // as a storage value or an order reference.
    language = detectLanguage(input.message, input.language ?? conversation.language)
    const conversationPhone = conversation.customer_phone

    // The brain sees the conversation so far (latest page) — never the
    // message that is being answered.
    const { messages: history } = await listMessagePage(conversation.id, { limit: 50 })

    const customerMessage = await addMessage({
      conversation_id: conversation.id,
      role: 'customer',
      body: input.message.trim(),
      source: 'customer',
    })
    if (!customerMessage) return jsonError('تعذر حفظ الرسالة', 500)

    // Handed off: the admin owns the thread. Acknowledge, do not answer.
    if (conversation.status === 'handed_off') {
      const ack = handoffReply(language)
      await addMessage({
        conversation_id: conversation.id,
        role: 'system',
        body: ack,
        source: 'rule',
        source_ref: 'awaiting_admin',
      })
      return NextResponse.json({
        conversation_id: conversation.id,
        reply: ack,
        intent: null,
        action: 'awaiting_admin',
        handoff: true,
        handoff_reason: 'handed_off',
        phone: conversationPhone,
        persisted: true,
        whatsapp_url: 'https://wa.me/201113614021',
        source_ref: 'awaiting_admin',
      })
    }

    if (language !== conversation.language) {
      await updateRowById<SupportConversation>(
        'public.support_conversations',
        { language },
        CONVERSATION_WRITE_COLUMNS,
        conversation.id,
      )
    }

    const result = await answer(input.message, {
      conversationId: conversation.id,
      customerPhone: conversation.customer_phone,
      language,
      history,
    })

    await addMessage({
      conversation_id: conversation.id,
      role: 'system',
      body: result.reply,
      source: result.source,
      source_ref: result.sourceRef,
    })

    if (result.action === 'handoff' && result.handoffReason !== null) {
      await createHandoff({
        conversation_id: conversation.id,
        reason: result.handoffReason,
      })
      await updateConversationStatus(conversation.id, 'handed_off')
    }

    if (result.proposal !== null) {
      try {
        await recordUnmatchedPhrase({
          phrase: result.proposal.phrase,
          normalized_phrase: result.proposal.normalizedPhrase,
          conversation_id: conversation.id,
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
      conversation_id: conversation.id,
      reply: result.reply,
      intent: result.intent,
      action: result.action,
      handoff: result.action === 'handoff',
      handoff_reason: result.handoffReason,
      phone: conversationPhone,
      persisted: true,
      whatsapp_url: 'https://wa.me/201113614021',
      source_ref: result.sourceRef,
    })
  } catch (error) {
    // Database unreachable: still answer instantly from the static model
    // catalog / site facts and hand off to WhatsApp, instead of failing
    // the customer. Nothing is persisted in this degraded mode.
    console.error('Support chat degraded (no persistence):', error instanceof Error ? error.message : error)
    try {
      const language = detectLanguage(input.message, input.language ?? 'ar')
      // Carried history keeps an unknown question from looping forever:
      // clarify once, then hand off to WhatsApp (honestly, unsaved).
      const history = input.history.map((item) => ({
        role: item.role,
        body: item.body,
        source_ref: item.sourceRef,
      })) as unknown as Parameters<typeof answer>[1]['history']
      const result = await answer(input.message, {
        conversationId: 'ephemeral',
        customerPhone: phone,
        language,
        history,
      })
      return NextResponse.json({
        // Temporary id the client contract accepts; persisted:false
        // tells the client not to store/poll it or claim a handoff.
        conversation_id: `ephemeral:${crypto.randomUUID()}`,
        reply: degradedReply(result.reply, language, result.intent),
        intent: result.intent,
        action: result.action,
        // Nothing was persisted, so no handoff happened — handoff
        // stays false and consistent with persisted:false. The
        // customer continues on WhatsApp instead.
        handoff: false,
        handoff_reason: 'degraded_mode',
        phone,
        persisted: false,
        whatsapp_url: 'https://wa.me/201113614021',
        source_ref: result.sourceRef,
      })
    } catch {
      return fail(error)
    }
  }
}
