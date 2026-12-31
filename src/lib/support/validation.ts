// Request-body validation for the support API.
//
// Every route parses its body through these functions. Bodies arrive
// as `unknown` (request.json() is untyped) and leave here as typed
// values — or as a ValidationError the route turns into a 400. No
// route ever casts a body, and no unchecked field ever reaches SQL.

export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requiredString(
  body: Record<string, unknown>,
  key: string,
  maxLength: number,
): string {
  const value = body[key]
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ValidationError(`الحقل ${key} مطلوب`)
  }
  if (value.trim().length > maxLength) {
    throw new ValidationError(`الحقل ${key} طويل جداً`)
  }
  return value.trim()
}

function optionalString(
  body: Record<string, unknown>,
  key: string,
  maxLength: number,
): string | null {
  const value = body[key]
  if (value === undefined || value === null) return null
  if (typeof value !== 'string' || value.trim() === '') return null
  if (value.trim().length > maxLength) {
    throw new ValidationError(`الحقل ${key} طويل جداً`)
  }
  return value.trim()
}

function optionalBoolean(body: Record<string, unknown>, key: string): boolean | undefined {
  const value = body[key]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'boolean') {
    throw new ValidationError(`الحقل ${key} يجب أن يكون true أو false`)
  }
  return value
}

function stringArray(
  body: Record<string, unknown>,
  key: string,
  maxItems: number,
  maxLength: number,
): string[] {
  const value = body[key]
  if (!Array.isArray(value)) {
    throw new ValidationError(`الحقل ${key} يجب أن يكون قائمة`)
  }
  if (value.length === 0) {
    throw new ValidationError(`الحقل ${key} لا يمكن أن يكون فارغاً`)
  }
  if (value.length > maxItems) {
    throw new ValidationError(`الحقل ${key} يحتوي على عناصر كثيرة جداً`)
  }
  return value.map((item) => {
    if (typeof item !== 'string' || item.trim() === '' || item.trim().length > maxLength) {
      throw new ValidationError(`عنصر غير صالح في ${key}`)
    }
    return item.trim()
  })
}

/** Parses a request body as a record, or throws ValidationError. */
export function parseBody(body: unknown): Record<string, unknown> {
  if (!isRecord(body)) {
    throw new ValidationError('جسم الطلب غير صالح')
  }
  return body
}

export interface ChatHistoryItem {
  role: 'customer' | 'system'
  body: string
  sourceRef: string | null
}

export interface ChatPostInput {
  conversationId: string | null
  phone: string | null
  name: string | null
  message: string
  language: 'ar' | 'en' | null
  /** Client-carried context for degraded (unpersisted) chats only. */
  history: ChatHistoryItem[]
}

function parseChatHistory(value: unknown): ChatHistoryItem[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > 20) {
    throw new ValidationError('سجل المحادثة غير صالح')
  }
  return value.map((item) => {
    if (!isRecord(item)) throw new ValidationError('سجل المحادثة غير صالح')
    const role = item['role']
    const body = item['body']
    if ((role !== 'customer' && role !== 'system') || typeof body !== 'string' || body.length > 2000) {
      throw new ValidationError('سجل المحادثة غير صالح')
    }
    return {
      role,
      body,
      sourceRef: typeof item['source_ref'] === 'string' ? item['source_ref'].slice(0, 64) : null,
    }
  })
}

const CONVERSATION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** True only for a stored-conversation UUID (never an ephemeral id). */
export function isConversationId(value: string | null | undefined): boolean {
  return typeof value === 'string' && CONVERSATION_ID_PATTERN.test(value)
}

export function parseChatPost(body: unknown): ChatPostInput {
  const record = parseBody(body)
  const languageRaw = record['language']
  let language: 'ar' | 'en' | null = null
  if (languageRaw !== undefined && languageRaw !== null) {
    if (languageRaw !== 'ar' && languageRaw !== 'en') {
      throw new ValidationError('اللغة يجب أن تكون ar أو en')
    }
    language = languageRaw
  }
  const conversationId = optionalString(record, 'conversation_id', 64)
  // A malformed id is rejected here, before any database lookup: it
  // must never reach SQL (where it would error into a degraded 200
  // that skips the phone check) and never bypass phone verification.
  if (conversationId !== null && !isConversationId(conversationId)) {
    throw new ValidationError('معرف المحادثة غير صالح')
  }
  return {
    conversationId,
    phone: optionalString(record, 'phone', 20),
    name: optionalString(record, 'name', 100),
    message: requiredString(record, 'message', 2000),
    language,
    history: parseChatHistory(record['history']),
  }
}

export interface AdminReplyInput {
  body: string
}

export function parseAdminReply(body: unknown): AdminReplyInput {
  const record = parseBody(body)
  return { body: requiredString(record, 'body', 5000) }
}

export interface KnowledgeCreateInput {
  intent: string
  triggerPhrases: string[]
  answerTemplate: string
  isActive: boolean
}

export function parseKnowledgeCreate(body: unknown): KnowledgeCreateInput {
  const record = parseBody(body)
  return {
    intent: requiredString(record, 'intent', 64),
    triggerPhrases: stringArray(record, 'trigger_phrases', 50, 200),
    answerTemplate: requiredString(record, 'answer_template', 5000),
    isActive: optionalBoolean(record, 'is_active') ?? true,
  }
}

export interface KnowledgeUpdateInput {
  intent?: string
  triggerPhrases?: string[]
  answerTemplate?: string
  isActive?: boolean
}

export function parseKnowledgeUpdate(body: unknown): KnowledgeUpdateInput {
  const record = parseBody(body)
  const result: KnowledgeUpdateInput = {}
  if (record['intent'] !== undefined) result.intent = requiredString(record, 'intent', 64)
  if (record['trigger_phrases'] !== undefined) {
    result.triggerPhrases = stringArray(record, 'trigger_phrases', 50, 200)
  }
  if (record['answer_template'] !== undefined) {
    result.answerTemplate = requiredString(record, 'answer_template', 5000)
  }
  const isActive = optionalBoolean(record, 'is_active')
  if (isActive !== undefined) result.isActive = isActive
  if (Object.keys(result).length === 0) {
    throw new ValidationError('لا توجد بيانات للتحديث')
  }
  return result
}

export interface ProposalApproveInput {
  intent: string
  triggerPhrases: string[]
  answerTemplate: string
}

export function parseProposalApprove(body: unknown): ProposalApproveInput {
  const record = parseBody(body)
  return {
    intent: requiredString(record, 'intent', 64),
    triggerPhrases: stringArray(record, 'trigger_phrases', 50, 200),
    answerTemplate: requiredString(record, 'answer_template', 5000),
  }
}

/** Clamped pagination from query params (limit 1..200, offset >= 0). */
export function parsePagination(
  searchParams: URLSearchParams,
  defaultLimit: number,
): { limit: number; offset: number } {
  const rawLimit = Number(searchParams.get('limit') ?? '')
  const rawOffset = Number(searchParams.get('offset') ?? '')
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 200) : defaultLimit
  const offset = Number.isFinite(rawOffset) ? Math.max(Math.trunc(rawOffset), 0) : 0
  return { limit, offset }
}

/**
 * Validates a ?status= style query param against its allowed values.
 * Returns undefined when absent; throws ValidationError when present
 * but not allowed. No casts: the match comes from `find` itself.
 */
export function parseEnumQueryParam<T extends string>(
  value: string | null,
  allowed: readonly T[],
  fieldName: string,
): T | undefined {
  if (value === null) return undefined
  const found = allowed.find((item) => item === value)
  if (found === undefined) {
    throw new ValidationError(`الحقل ${fieldName} غير صحيح`)
  }
  return found
}
