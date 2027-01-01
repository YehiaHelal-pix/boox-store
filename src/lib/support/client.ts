// Typed client for the customer support chat API.
//
// The SupportChat component talks to /api/support/chat only through
// these functions. Responses are validated with type guards — a
// malformed payload is a thrown Error, never a silent cast.

import type { SupportLanguage } from '@/types/database'

export type ChatRole = 'customer' | 'system' | 'admin'

export interface ChatMessageItem {
  id: string
  role: ChatRole
  body: string
  created_at: string
}

export interface ChatPostResponse {
  conversation_id: string
  reply: string
  intent: string | null
  action: 'answered' | 'handoff' | 'ask' | 'awaiting_admin'
  handoff: boolean
  handoff_reason: string | null
  phone: string
}

export class SupportApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'SupportApiError'
  }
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

function parseChatPostResponse(value: unknown): ChatPostResponse {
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
  if (status !== 'active' && status !== 'handed_off' && status !== 'closed') {
    throw new Error('حالة المحادثة غير صالحة من الخادم')
  }
  if (language !== 'ar' && language !== 'en') {
    throw new Error('لغة المحادثة غير صالحة من الخادم')
  }
  return {
    id: value['id'],
    customer_phone: value['customer_phone'],
    customer_name: typeof value['customer_name'] === 'string' ? value['customer_name'] : null,
    status,
    language,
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
}): Promise<ChatPostResponse> {
  const response = await fetch('/api/support/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      conversation_id: input.conversationId,
      phone: input.phone,
      name: input.name,
      message: input.message,
      language: input.language,
    }),
  })
  if (!response.ok) throw new SupportApiError(await readError(response), response.status)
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
  if (!response.ok) throw new SupportApiError(await readError(response), response.status)
  const data: unknown = await response.json()
  return parseConversationResponse(data)
}
