// Typed client for the customer support chat API.
//
// The SupportChat component talks to /api/support/chat only through
// these functions. Responses are validated with type guards — a
// malformed payload is a thrown Error, never a silent cast.

import type { SupportLanguage } from '../../types/database'

export type ChatRole = 'customer' | 'system' | 'admin'

export interface ChatMessageItem {
  id: string
  role: ChatRole
  body: string
  created_at: string
  source_ref?: string | null
}

export interface ChatPostResponse {
  /** Real conversation id, or an `ephemeral:` id when nothing was saved. */
  conversation_id: string
  reply: string
  intent: string | null
  action: 'answered' | 'handoff' | 'ask' | 'awaiting_admin'
  handoff: boolean
  handoff_reason: string | null
  phone: string
  /** False in degraded mode: not saved, no team handoff happened. */
  persisted: boolean
  whatsapp_url: string | null
  source_ref: string | null
}

export function isEphemeralConversationId(id: string | null | undefined): boolean {
  return typeof id === 'string' && id.startsWith('ephemeral:')
}

export interface ConversationResponse {
  id: string
  customer_phone: string
  customer_name: string | null
  status: 'active' | 'handed_off' | 'closed'
  language: SupportLanguage
  messages: ChatMessageItem[]
  has_more_messages: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isChatMessage(value: unknown): value is ChatMessageItem {
  if (!isRecord(value)) return false
  return (
    typeof value['id'] === 'string' &&
    (value['role'] === 'customer' || value['role'] === 'system' || value['role'] === 'admin') &&
    typeof value['body'] === 'string' &&
    typeof value['created_at'] === 'string'
  )
}

export function parseChatPostResponse(value: unknown): ChatPostResponse {
  if (!isRecord(value)) throw new Error('استجابة غير صالحة من الخادم')
  const action = value['action']
  if (
    action !== 'answered' &&
    action !== 'handoff' &&
    action !== 'ask' &&
    action !== 'awaiting_admin'
  ) {
    throw new Error('استجابة غير صالحة من الخادم')
  }
  if (
    typeof value['conversation_id'] !== 'string' ||
    typeof value['reply'] !== 'string' ||
    typeof value['handoff'] !== 'boolean'
  ) {
    throw new Error('استجابة غير صالحة من الخادم')
  }
  return {
    conversation_id: value['conversation_id'],
    reply: value['reply'],
    intent: typeof value['intent'] === 'string' ? value['intent'] : null,
    action,
    handoff: value['handoff'],
    handoff_reason: typeof value['handoff_reason'] === 'string' ? value['handoff_reason'] : null,
    phone: typeof value['phone'] === 'string' ? value['phone'] : '',
    // Older payloads without the flag were always persisted.
    persisted: value['persisted'] !== false,
    whatsapp_url: typeof value['whatsapp_url'] === 'string' ? value['whatsapp_url'] : null,
    source_ref: typeof value['source_ref'] === 'string' ? value['source_ref'] : null,
  }
}

function parseConversationResponse(value: unknown): ConversationResponse {
  if (!isRecord(value)) throw new Error('استجابة غير صالحة من الخادم')
  if (
    typeof value['id'] !== 'string' ||
    typeof value['customer_phone'] !== 'string' ||
    !Array.isArray(value['messages']) ||
    !value['messages'].every(isChatMessage)
  ) {
    throw new Error('استجابة غير صالحة من الخادم')
  }
  const status = value['status']
  const language = value['language']
  return {
    id: value['id'],
    customer_phone: value['customer_phone'],
    customer_name: typeof value['customer_name'] === 'string' ? value['customer_name'] : null,
    status:
      status === 'active' || status === 'handed_off' || status === 'closed' ? status : 'active',
    language: language === 'en' ? 'en' : 'ar',
    messages: value['messages'],
    has_more_messages: value['has_more_messages'] === true,
  }
}

async function readError(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json()
    if (isRecord(data) && typeof data['error'] === 'string') return data['error']
  } catch {
    // Fall through to the generic message below.
  }
  return 'حدث خطأ غير متوقع'
}

export async function sendChatMessage(input: {
  conversationId: string | null
  phone: string
  name: string | null
  message: string
  language: SupportLanguage
  history?: ChatMessageItem[]
}): Promise<ChatPostResponse> {
  const response = await fetch('/api/support/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // An ephemeral (unpersisted) chat continues by carried history,
      // never by pretending the temporary id is a stored conversation.
      conversation_id: isEphemeralConversationId(input.conversationId) ? null : input.conversationId,
      phone: input.phone,
      name: input.name,
      message: input.message,
      language: input.language,
      history: (input.history ?? [])
        .filter((item) => item.role === 'customer' || item.role === 'system')
        .slice(-20)
        .map((item) => ({ role: item.role, body: item.body, source_ref: item.source_ref ?? null })),
    }),
  })
  if (!response.ok) throw new Error(await readError(response))
  const data: unknown = await response.json()
  return parseChatPostResponse(data)
}

export async function fetchConversationHistory(input: {
  conversationId: string
  phone: string
  before?: string
  limit?: number
}): Promise<ConversationResponse> {
  const params = new URLSearchParams({
    phone: input.phone,
    limit: String(input.limit ?? 50),
  })
  if (input.before) params.set('before', input.before)
  const response = await fetch(`/api/support/chat/${input.conversationId}?${params.toString()}`)
  if (!response.ok) throw new Error(await readError(response))
  const data: unknown = await response.json()
  return parseConversationResponse(data)
}
