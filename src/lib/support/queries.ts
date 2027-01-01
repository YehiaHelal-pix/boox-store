// Data layer for the AI customer-service system (neon/0002).
//
// One place for every support query, following the repo's data-layer
// patterns (src/lib/db.ts + sql-helpers.ts): parameterized SQL only,
// allowlisted write columns, typed rows. No SQL lives in routes or in
// the brain — the brain asks this module for facts and composes
// replies from what it returns.

import { getPool, query, queryOne } from '@/lib/db'
import { insertRow, updateRowById } from '@/lib/sql-helpers'
import type {
  SupportConversation,
  SupportConversationStatus,
  SupportConversationWithHandoff,
  SupportConversationWithMessages,
  SupportHandoff,
  SupportKnowledge,
  SupportLanguage,
  SupportMessage,
  SupportMessageRole,
  SupportMessageSource,
  SupportProposal,
  SupportProposalStatus,
} from '@/types/database'
import { sameModel, signatureOfModel, type ModelSignature } from '@/lib/support/entities'

export const CONVERSATION_WRITE_COLUMNS = [
  'customer_phone',
  'customer_name',
  'order_id',
  'status',
  'language',
] as const

export const MESSAGE_WRITE_COLUMNS = [
  'conversation_id',
  'role',
  'body',
  'source',
  'source_ref',
] as const

export const KNOWLEDGE_WRITE_COLUMNS = [
  'intent',
  'trigger_phrases',
  'answer_template',
  'is_active',
  'updated_by',
] as const

export const PROPOSAL_WRITE_COLUMNS = [
  'phrase',
  'normalized_phrase',
  'suggested_intent',
  'suggested_answer',
  'occurrences',
  'status',
  'conversation_id',
  'resolved_at',
  'resolved_by',
] as const

// ---------------------------------------------------------------------------
// Site settings (the shop's own values — never hardcoded in the brain)
// ---------------------------------------------------------------------------

export type SiteConfig = Record<string, unknown>

/** The `site_config` JSONB row, or an empty object when nothing is set. */
export async function getSiteConfig(): Promise<SiteConfig> {
  const row = await queryOne<{ value: SiteConfig | null }>(
    `SELECT value FROM public.site_settings WHERE "key" = $1`,
    ['site_config'],
  )
  const value = row?.value
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

/** A string setting, or null when the key is missing or not a string. */
export function getStringSetting(config: SiteConfig, key: string): string | null {
  const value = config[key]
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

// ---------------------------------------------------------------------------
// Conversations
// ---------------------------------------------------------------------------

export async function createConversation(input: {
  customer_phone: string
  customer_name?: string | null
  language?: SupportLanguage
}): Promise<SupportConversation | null> {
  return insertRow<SupportConversation>(
    'public.support_conversations',
    {
      customer_phone: input.customer_phone,
      customer_name: input.customer_name ?? null,
      language: input.language ?? 'ar',
    },
    CONVERSATION_WRITE_COLUMNS,
  )
}

export async function getConversationById(id: string): Promise<SupportConversation | null> {
  return queryOne<SupportConversation>(
    `SELECT * FROM public.support_conversations WHERE id = $1`,
    [id],
  )
}

/** A conversation with its latest messages, oldest first (paginated). */
export async function getConversationWithMessages(
  id: string,
  opts: { limit?: number; before?: string } = {},
): Promise<SupportConversationWithMessages | null> {
  const conversation = await getConversationById(id)
  if (!conversation) return null
  const { messages, hasMore } = await listMessagePage(id, opts)
  return { ...conversation, messages, has_more_messages: hasMore }
}

export async function updateConversationStatus(
  id: string,
  status: SupportConversationStatus,
): Promise<SupportConversation | null> {
  return updateRowById<SupportConversation>(
    'public.support_conversations',
    { status },
    CONVERSATION_WRITE_COLUMNS,
    id,
  )
}

/**
 * Closes a conversation and resolves its open handoffs in one transaction.
 * The conversation row is locked first so concurrent replies serialize
 * against closure instead of racing between separate status/message writes.
 */
export async function closeConversationAndResolveHandoffs(
  id: string,
  adminId: string | null,
): Promise<SupportConversation | null> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const currentResult = await client.query<SupportConversation>(
      `SELECT * FROM public.support_conversations WHERE id = $1 FOR UPDATE`,
      [id],
    )
    const current = currentResult.rows[0]
    if (!current) {
      await client.query('ROLLBACK')
      return null
    }

    await client.query(
      `UPDATE public.support_conversations
          SET status = 'closed', updated_at = now()
        WHERE id = $1`,
      [id],
    )
    await client.query(
      `UPDATE public.support_handoffs
          SET resolved_at = now(), admin_id = COALESCE(admin_id, $2)
        WHERE conversation_id = $1 AND resolved_at IS NULL`,
      [id, adminId],
    )

    const updatedResult = await client.query<SupportConversation>(
      `SELECT * FROM public.support_conversations WHERE id = $1`,
      [id],
    )
    const updated = updatedResult.rows[0]
    if (!updated) throw new Error('تعذر تحميل المحادثة بعد الإغلاق')

    await client.query('COMMIT')
    return updated
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

/** Bumps updated_at so the inbox sorts by last activity. */
export async function touchConversation(id: string): Promise<void> {
  await query(`UPDATE public.support_conversations SET updated_at = now() WHERE id = $1`, [id])
}

export interface InboxFilter {
  status?: SupportConversationStatus
  limit?: number
  offset?: number
}

/**
 * Admin inbox: conversations newest-activity first, each with its
 * message count and its open handoff (if any). Handoffs are fetched
 * in one query and merged in code — no denormalized join shape.
 */
export async function listConversationsForAdmin(
  filter: InboxFilter = {},
): Promise<SupportConversationWithHandoff[]> {
  const limit = filter.limit ?? 50
  const offset = filter.offset ?? 0
  const conditions: string[] = []
  const params: unknown[] = []
  if (filter.status) {
    params.push(filter.status)
    conditions.push(`status = $${params.length}`)
  }
  params.push(limit, offset)
  const conversations = await query<SupportConversation>(
    `SELECT * FROM public.support_conversations
      ${conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''}
      ORDER BY updated_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  )
  if (conversations.length === 0) return []

  const ids = conversations.map((c) => c.id)
  const counts = await query<{ conversation_id: string; count: string }>(
    `SELECT conversation_id, COUNT(*)::text AS count
       FROM public.support_messages
      WHERE conversation_id = ANY($1::uuid[])
      GROUP BY conversation_id`,
    [ids],
  )
  const handoffs = await query<SupportHandoff>(
    `SELECT * FROM public.support_handoffs
      WHERE conversation_id = ANY($1::uuid[]) AND resolved_at IS NULL
      ORDER BY created_at DESC`,
    [ids],
  )

  const countById = new Map(counts.map((row) => [row.conversation_id, Number(row.count)]))
  const handoffById = new Map<string, SupportHandoff>()
  for (const handoff of handoffs) {
    if (!handoffById.has(handoff.conversation_id)) handoffById.set(handoff.conversation_id, handoff)
  }

  return conversations.map((conversation) => ({
    ...conversation,
    message_count: countById.get(conversation.id) ?? 0,
    open_handoff: handoffById.get(conversation.id) ?? null,
  }))
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

export async function addMessage(input: {
  conversation_id: string
  role: SupportMessageRole
  body: string
  source: SupportMessageSource
  source_ref?: string | null
}): Promise<SupportMessage | null> {
  const message = await insertRow<SupportMessage>(
    'public.support_messages',
    {
      conversation_id: input.conversation_id,
      role: input.role,
      body: input.body,
      source: input.source,
      source_ref: input.source_ref ?? null,
    },
    MESSAGE_WRITE_COLUMNS,
  )
  if (message) await touchConversation(input.conversation_id)
  return message
}

/**
 * Saves an admin reply only while the conversation is open and transfers
 * the thread to human handling in the same transaction. The row lock
 * serializes this operation against closeConversationAndResolveHandoffs:
 * after a close commits, no late admin message can enter the closed thread.
 */
export async function addAdminReplyToOpenConversation(input: {
  conversation_id: string
  body: string
  admin_id: string
}): Promise<SupportMessage | null> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const conversationResult = await client.query<SupportConversation>(
      `SELECT * FROM public.support_conversations WHERE id = $1 FOR UPDATE`,
      [input.conversation_id],
    )
    const conversation = conversationResult.rows[0]
    if (!conversation || conversation.status === 'closed') {
      await client.query('ROLLBACK')
      return null
    }

    await client.query(
      `UPDATE public.support_conversations
          SET status = 'handed_off', updated_at = now()
        WHERE id = $1`,
      [input.conversation_id],
    )
    const messageResult = await client.query<SupportMessage>(
      `INSERT INTO public.support_messages
         (conversation_id, role, body, source, source_ref)
       VALUES ($1, 'admin', $2, 'admin', $3)
       RETURNING *`,
      [input.conversation_id, input.body, input.admin_id],
    )
    const message = messageResult.rows[0]
    if (!message) throw new Error('تعذر حفظ رد الموظف')

    await client.query('COMMIT')
    return message
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export type CustomerSupportTurnStart =
  | { kind: 'not_found' }
  | { kind: 'phone_mismatch' }
  | { kind: 'closed' }
  | {
      kind: 'active' | 'handed_off'
      conversation: SupportConversation
      history: SupportMessage[]
    }

/**
 * Serializes a customer message against admin replies and closure.
 * The conversation row is locked before history is read or any message
 * is inserted. A closed thread therefore never receives a new customer
 * message; a handed-off thread records its acknowledgement atomically.
 */
export async function beginCustomerSupportTurn(input: {
  conversation_id: string
  customer_phone: string
  body: string
  language: SupportLanguage
  awaiting_admin_acknowledgement: string
}): Promise<CustomerSupportTurnStart> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const conversationResult = await client.query<SupportConversation>(
      `SELECT * FROM public.support_conversations WHERE id = $1 FOR UPDATE`,
      [input.conversation_id],
    )
    const conversation = conversationResult.rows[0]
    if (!conversation) {
      await client.query('ROLLBACK')
      return { kind: 'not_found' }
    }
    if (conversation.customer_phone !== input.customer_phone) {
      await client.query('ROLLBACK')
      return { kind: 'phone_mismatch' }
    }
    if (conversation.status === 'closed') {
      await client.query('ROLLBACK')
      return { kind: 'closed' }
    }

    const historyResult = await client.query<SupportMessage>(
      `SELECT * FROM public.support_messages
        WHERE conversation_id = $1
        ORDER BY created_at DESC
        LIMIT 50`,
      [input.conversation_id],
    )

    const customerMessageResult = await client.query<SupportMessage>(
      `INSERT INTO public.support_messages
         (conversation_id, role, body, source)
       VALUES ($1, 'customer', $2, 'customer')
       RETURNING *`,
      [input.conversation_id, input.body],
    )
    if (!customerMessageResult.rows[0]) throw new Error('تعذر حفظ رسالة العميل')

    if (conversation.status === 'handed_off') {
      await client.query(
        `INSERT INTO public.support_messages
           (conversation_id, role, body, source, source_ref)
         VALUES ($1, 'system', $2, 'rule', 'awaiting_admin')`,
        [input.conversation_id, input.awaiting_admin_acknowledgement],
      )
    }

    await client.query(
      `UPDATE public.support_conversations
          SET language = $2, updated_at = now()
        WHERE id = $1`,
      [input.conversation_id, input.language],
    )

    await client.query('COMMIT')
    return {
      kind: conversation.status,
      conversation: { ...conversation, language: input.language },
      history: historyResult.rows.reverse(),
    }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export type AssistantSupportTurnCompletion =
  | { kind: 'not_found' }
  | { kind: 'closed' }
  | { kind: 'handed_off' }
  | { kind: 'saved'; status: 'active' | 'handed_off' }

/**
 * Persists the assistant answer only if the thread is still active.
 * If an employee took over while the model was answering, the assistant
 * stores only the waiting acknowledgement. If the thread was closed,
 * it stores nothing and cannot change the terminal status.
 */
export async function completeAssistantSupportTurn(input: {
  conversation_id: string
  language: SupportLanguage
  reply: string
  source: SupportMessageSource
  source_ref: string | null
  handoff_reason: string | null
  awaiting_admin_acknowledgement: string
}): Promise<AssistantSupportTurnCompletion> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const conversationResult = await client.query<SupportConversation>(
      `SELECT * FROM public.support_conversations WHERE id = $1 FOR UPDATE`,
      [input.conversation_id],
    )
    const conversation = conversationResult.rows[0]
    if (!conversation) {
      await client.query('ROLLBACK')
      return { kind: 'not_found' }
    }
    if (conversation.status === 'closed') {
      await client.query('ROLLBACK')
      return { kind: 'closed' }
    }

    if (conversation.status === 'handed_off') {
      await client.query(
        `INSERT INTO public.support_messages
           (conversation_id, role, body, source, source_ref)
         VALUES ($1, 'system', $2, 'rule', 'awaiting_admin')`,
        [input.conversation_id, input.awaiting_admin_acknowledgement],
      )
      await client.query(
        `UPDATE public.support_conversations SET updated_at = now() WHERE id = $1`,
        [input.conversation_id],
      )
      await client.query('COMMIT')
      return { kind: 'handed_off' }
    }

    const assistantMessageResult = await client.query<SupportMessage>(
      `INSERT INTO public.support_messages
         (conversation_id, role, body, source, source_ref)
       VALUES ($1, 'system', $2, $3, $4)
       RETURNING *`,
      [input.conversation_id, input.reply, input.source, input.source_ref],
    )
    if (!assistantMessageResult.rows[0]) throw new Error('تعذر حفظ رد المساعد')

    if (input.handoff_reason !== null) {
      await client.query(
        `INSERT INTO public.support_handoffs (conversation_id, reason, admin_id)
         VALUES ($1, $2, NULL)`,
        [input.conversation_id, input.handoff_reason],
      )
      await client.query(
        `UPDATE public.support_conversations
            SET status = 'handed_off', language = $2, updated_at = now()
          WHERE id = $1`,
        [input.conversation_id, input.language],
      )
      await client.query('COMMIT')
      return { kind: 'saved', status: 'handed_off' }
    }

    await client.query(
      `UPDATE public.support_conversations
          SET language = $2, updated_at = now()
        WHERE id = $1`,
      [input.conversation_id, input.language],
    )
    await client.query('COMMIT')
    return { kind: 'saved', status: 'active' }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export interface MessagePage {
  /** Oldest first within the page. */
  messages: SupportMessage[]
  /** True when an older page exists (pass the oldest created_at as `before`). */
  hasMore: boolean
}

/**
 * One page of a conversation's messages, newest page first.
 * Cursor pagination (`before` = created_at of the oldest message on
 * the current page) keeps reads bounded no matter how long the
 * conversation grows — the table is append-only and unbounded.
 */
export async function listMessagePage(
  conversationId: string,
  opts: { limit?: number; before?: string } = {},
): Promise<MessagePage> {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 100)
  const conditions = ['conversation_id = $1']
  const params: unknown[] = [conversationId]
  if (opts.before) {
    params.push(opts.before)
    conditions.push(`created_at < $${params.length}`)
  }
  params.push(limit + 1)
  const rows = await query<SupportMessage>(
    `SELECT * FROM public.support_messages
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC LIMIT $${params.length}`,
    params,
  )
  const hasMore = rows.length > limit
  const page = hasMore ? rows.slice(0, limit) : rows
  return { messages: page.reverse(), hasMore }
}

// ---------------------------------------------------------------------------
// Knowledge
// ---------------------------------------------------------------------------

export async function getActiveKnowledge(): Promise<SupportKnowledge[]> {
  return query<SupportKnowledge>(
    `SELECT * FROM public.support_knowledge
      WHERE is_active = true ORDER BY updated_at DESC`,
  )
}

export async function getKnowledgeByIntent(intent: string): Promise<SupportKnowledge | null> {
  return queryOne<SupportKnowledge>(
    `SELECT * FROM public.support_knowledge
      WHERE intent = $1 AND is_active = true ORDER BY updated_at DESC LIMIT 1`,
    [intent],
  )
}

export async function listKnowledgeRows(
  opts: { limit?: number; offset?: number } = {},
): Promise<SupportKnowledge[]> {
  const limit = Math.min(Math.max(opts.limit ?? 100, 1), 200)
  const offset = Math.max(opts.offset ?? 0, 0)
  return query<SupportKnowledge>(
    `SELECT * FROM public.support_knowledge
      ORDER BY intent ASC, updated_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset],
  )
}

export async function getKnowledgeRow(id: string): Promise<SupportKnowledge | null> {
  return queryOne<SupportKnowledge>(
    `SELECT * FROM public.support_knowledge WHERE id = $1`,
    [id],
  )
}

export async function createKnowledgeRow(input: {
  intent: string
  trigger_phrases: string[]
  answer_template: string
  updated_by?: string | null
}): Promise<SupportKnowledge | null> {
  return insertRow<SupportKnowledge>(
    'public.support_knowledge',
    {
      intent: input.intent,
      trigger_phrases: input.trigger_phrases,
      answer_template: input.answer_template,
      updated_by: input.updated_by ?? null,
    },
    KNOWLEDGE_WRITE_COLUMNS,
  )
}

export async function updateKnowledgeRow(
  id: string,
  input: {
    intent?: string
    trigger_phrases?: string[]
    answer_template?: string
    is_active?: boolean
    updated_by?: string | null
  },
): Promise<SupportKnowledge | null> {
  return updateRowById<SupportKnowledge>(
    'public.support_knowledge',
    input,
    KNOWLEDGE_WRITE_COLUMNS,
    id,
  )
}

export async function deleteKnowledgeRow(id: string): Promise<void> {
  await query(`DELETE FROM public.support_knowledge WHERE id = $1`, [id])
}

// ---------------------------------------------------------------------------
// Handoffs
// ---------------------------------------------------------------------------

export async function createHandoff(input: {
  conversation_id: string
  reason: string
  admin_id?: string | null
}): Promise<SupportHandoff | null> {
  return insertRow<SupportHandoff>(
    'public.support_handoffs',
    {
      conversation_id: input.conversation_id,
      reason: input.reason,
      admin_id: input.admin_id ?? null,
    },
    ['conversation_id', 'reason', 'admin_id'],
  )
}

/** Marks every open handoff on the conversation resolved. */
export async function resolveOpenHandoffs(
  conversationId: string,
  adminId: string | null,
): Promise<void> {
  await query(
    `UPDATE public.support_handoffs
        SET resolved_at = now(), admin_id = COALESCE(admin_id, $2)
      WHERE conversation_id = $1 AND resolved_at IS NULL`,
    [conversationId, adminId],
  )
}

export async function getOpenHandoff(conversationId: string): Promise<SupportHandoff | null> {
  return queryOne<SupportHandoff>(
    `SELECT * FROM public.support_handoffs
      WHERE conversation_id = $1 AND resolved_at IS NULL
      ORDER BY created_at DESC LIMIT 1`,
    [conversationId],
  )
}

// ---------------------------------------------------------------------------
// Proposals (admin-approved learning)
// ---------------------------------------------------------------------------

/**
 * Records a phrasing the system did not understand. The same normalized
 * phrase collapses into one row with an occurrences counter — the
 * volume of customers is what surfaces it to the admin.
 */
export async function recordUnmatchedPhrase(input: {
  phrase: string
  normalized_phrase: string
  conversation_id?: string | null
}): Promise<void> {
  await query(
    `INSERT INTO public.support_proposals
       (phrase, normalized_phrase, conversation_id)
     VALUES ($1, $2, $3)
     ON CONFLICT (normalized_phrase) DO UPDATE
       SET occurrences = public.support_proposals.occurrences + 1,
           updated_at = now()`,
    [input.phrase, input.normalized_phrase, input.conversation_id ?? null],
  )
}

export async function listProposals(
  status: SupportProposalStatus | null = null,
  opts: { limit?: number; offset?: number } = {},
): Promise<SupportProposal[]> {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 200)
  const offset = Math.max(opts.offset ?? 0, 0)
  if (status) {
    return query<SupportProposal>(
      `SELECT * FROM public.support_proposals
        WHERE status = $1 ORDER BY occurrences DESC, updated_at DESC
        LIMIT $2 OFFSET $3`,
      [status, limit, offset],
    )
  }
  return query<SupportProposal>(
    `SELECT * FROM public.support_proposals
      ORDER BY status ASC, occurrences DESC, updated_at DESC
      LIMIT $1 OFFSET $2`,
    [limit, offset],
  )
}

export async function getProposalById(id: string): Promise<SupportProposal | null> {
  return queryOne<SupportProposal>(
    `SELECT * FROM public.support_proposals WHERE id = $1`,
    [id],
  )
}

export async function rejectProposal(id: string, adminId: string | null): Promise<SupportProposal | null> {
  return updateRowById<SupportProposal>(
    'public.support_proposals',
    { status: 'rejected', resolved_at: new Date().toISOString(), resolved_by: adminId },
    PROPOSAL_WRITE_COLUMNS,
    id,
  )
}

/**
 * Approves a proposal: creates the knowledge row the admin wrote
 * (intent + trigger + answer) and marks the proposal approved, in one
 * transaction — a knowledge row must never exist without its proposal
 * being marked, and vice versa.
 */
export async function approveProposal(input: {
  proposal_id: string
  intent: string
  trigger_phrases: string[]
  answer_template: string
  admin_id: string | null
}): Promise<{ proposal: SupportProposal; knowledge: SupportKnowledge }> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')

    const knowledgeResult = await client.query<SupportKnowledge>(
      `INSERT INTO public.support_knowledge
         (intent, trigger_phrases, answer_template, updated_by)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [input.intent, input.trigger_phrases, input.answer_template, input.admin_id],
    )
    const knowledge = knowledgeResult.rows[0]
    if (!knowledge) throw new Error('تعذر إنشاء المعرفة')

    const proposalResult = await client.query<SupportProposal>(
      `UPDATE public.support_proposals
          SET status = 'approved', resolved_at = now(), resolved_by = $2
        WHERE id = $1 RETURNING *`,
      [input.proposal_id, input.admin_id],
    )
    const proposal = proposalResult.rows[0]
    if (!proposal) throw new Error('الاقتراح غير موجود')

    await client.query('COMMIT')
    return { proposal, knowledge }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

// ---------------------------------------------------------------------------
// Brain lookups: products and orders, from the live tables only.
// ---------------------------------------------------------------------------

/** The columns the brain needs from a product row. Nothing more. */
export interface BrainProduct {
  id: string
  name: string
  slug: string
  model: string
  storage: string
  storage_size: string | null
  color: string
  condition: string
  price: number | null
  price_on_inquiry: boolean | null
  price_hidden: boolean | null
  in_stock: boolean | null
  stock_quantity: number | null
  is_available: boolean | null
  warranty_days: number | null
}

function toBrainPrice(value: string | number | null): number | null {
  if (value === null || value === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Products matching a model signature, narrowed by storage and color
 * when the customer gave them.
 *
 * Scale design (two layers, both required):
 *  1. SQL does a coarse filter with ILIKE patterns served by the
 *     trigram index on products.model (0002) — only matching rows
 *     cross the wire, never the whole catalog.
 *  2. Code verifies every returned row's exact signature
 *     (signatureOfModel + sameModel) — the LIKE patterns are coarse
 *     by design (e.g. generation "1" would also match "18"), so the
 *     exact match is decided here, never by the pattern alone.
 * A model the shop does not sell can never be returned.
 */
export async function getBrainProductsBySignature(
  signature: ModelSignature,
  storage: string | null,
  color: string | null,
): Promise<BrainProduct[]> {
  const conditions: string[] = []
  const params: unknown[] = []

  const like = (pattern: string): string => {
    params.push(pattern)
    return `model ILIKE $${params.length}`
  }
  const notLike = (pattern: string): string => {
    params.push(pattern)
    return `model NOT ILIKE $${params.length}`
  }

  // Generation: " 18 " mid-string or " 18" at the end ("iPhone 18",
  // "iPhone 18 Pro Max"). The space guards against "1" matching "18".
  const generation = String(signature.generation)
  conditions.push(`(${like(`% ${generation} %`)} OR ${like(`% ${generation}`)})`)

  switch (signature.variant) {
    case 'pro_max':
      conditions.push(`${like('%Pro%')} AND ${like('%Max%')}`)
      break
    case 'pro':
      conditions.push(`${like('%Pro%')} AND ${notLike('%Max%')}`)
      break
    case 'plus':
      conditions.push(like('%Plus%'))
      break
    case 'mini':
      conditions.push(like('%Mini%'))
      break
    case 'se':
      conditions.push(like('% SE %'))
      break
    case 'base':
      conditions.push(
        `${notLike('%Pro%')} AND ${notLike('%Max%')} AND ${notLike('%Plus%')} AND ${notLike('%Mini%')} AND ${notLike('% SE %')}`,
      )
      break
  }

  if (storage) {
    // SECURITY: storage is user-influenced and bound as an ILIKE pattern —
    // escape %, _ and \ so a wildcard cannot widen the match. (No % added:
    // the original match is exact, case-insensitive.)
    const escapedStorage = storage.replace(/[%_\\]/g, '\\$&')
    params.push(escapedStorage, escapedStorage)
    conditions.push(`(storage ILIKE $${params.length - 1} OR storage_size ILIKE $${params.length})`)
  }
  if (color) {
    params.push(color)
    conditions.push(`color = $${params.length}`)
  }

  const rows = await query<{
    id: string
    name: string
    slug: string
    model: string
    storage: string
    storage_size: string | null
    color: string
    condition: string
    price: string | null
    price_on_inquiry: boolean | null
    price_hidden: boolean | null
    in_stock: boolean | null
    stock_quantity: number | null
    is_available: boolean | null
    warranty_days: number | null
  }>(
    `SELECT id, name, slug, model, storage, storage_size, color, condition,
            price, price_on_inquiry, price_hidden, in_stock, stock_quantity,
            is_available, warranty_days
       FROM public.products
      WHERE is_visible = true AND ${conditions.join(' AND ')}
      ORDER BY display_order ASC LIMIT 50`,
    params,
  )

  return rows
    .map((row) => ({ ...row, price: toBrainPrice(row.price) }))
    .filter((product) => {
      const productSignature = signatureOfModel(product.model)
      return productSignature !== null && sameModel(signature, productSignature)
    })
}

/** Distinct colors the shop actually sells, for entity extraction. */
export async function getDistinctColors(): Promise<string[]> {
  const rows = await query<{ color: string }>(
    `SELECT DISTINCT color FROM public.products
      WHERE is_visible = true AND color <> '' ORDER BY color ASC`,
  )
  return rows.map((row) => row.color)
}

export interface BrainOrder {
  id: string
  customer_name: string
  customer_phone: string
  product_id: string | null
  product_name: string | null
  quantity: number | null
  total_price: number | null
  status: string
  created_at: string
  order_number?: string | null
  payment_status?: string | null
  payment_rejection_reason?: string | null
}

/** BX order reference lookup. Phone match keeps order/payment data private. */
export async function findOrderByNumberAndPhone(orderNumber: string, phone: string): Promise<BrainOrder | null> {
  const row = await queryOne<Omit<BrainOrder, 'total_price'> & { total_price: string | null }>(
    `SELECT o.id, o.order_number, o.customer_name, o.customer_phone, o.product_id,
            o.quantity, o.total_price, o.status, o.payment_status,
            o.payment_rejection_reason, o.created_at, p.name AS product_name
       FROM public.orders o LEFT JOIN public.products p ON p.id = o.product_id
      WHERE o.order_number = $1 AND o.customer_phone = $2 LIMIT 1`,
    [orderNumber, phone],
  )
  return row ? { ...row, total_price: toBrainPrice(row.total_price) } : null
}

/** A customer's orders, newest first. Phone must match exactly. */
export async function findOrdersByPhone(phone: string, limit = 3): Promise<BrainOrder[]> {
  const rows = await query<{
    id: string
    customer_name: string
    customer_phone: string
    product_id: string | null
    quantity: number | null
    total_price: string | null
    status: string
    order_number: string | null
    payment_status: string | null
    payment_rejection_reason: string | null
    created_at: string
    product_name: string | null
  }>(
    `SELECT o.id, o.customer_name, o.customer_phone, o.product_id,
            o.quantity, o.total_price, o.status, o.order_number, o.payment_status,
            o.payment_rejection_reason, o.created_at, p.name AS product_name
       FROM public.orders o
       LEFT JOIN public.products p ON p.id = o.product_id
      WHERE o.customer_phone = $1
      ORDER BY o.created_at DESC LIMIT $2`,
    [phone, limit],
  )
  return rows.map((row) => ({ ...row, total_price: toBrainPrice(row.total_price) }))
}

/** One order by its exact id — only returned when the phone matches. */
export async function findOrderByIdAndPhone(id: string, phone: string): Promise<BrainOrder | null> {
  const orders = await query<{
    id: string
    customer_name: string
    customer_phone: string
    product_id: string | null
    quantity: number | null
    total_price: string | null
    status: string
    order_number: string | null
    payment_status: string | null
    payment_rejection_reason: string | null
    created_at: string
    product_name: string | null
  }>(
    `SELECT o.id, o.customer_name, o.customer_phone, o.product_id,
            o.quantity, o.total_price, o.status, o.order_number, o.payment_status,
            o.payment_rejection_reason, o.created_at, p.name AS product_name
       FROM public.orders o
       LEFT JOIN public.products p ON p.id = o.product_id
      WHERE o.id = $1 AND o.customer_phone = $2`,
    [id, phone],
  )
  const row = orders[0]
  return row ? { ...row, total_price: toBrainPrice(row.total_price) } : null
}

/** Aggregate-only support operations metrics for the separate admin inbox. */
export interface SupportOverviewMetrics {
  generated_at: string
  period_days: 30
  conversations: {
    active: number
    waiting_for_team: number
    closed: number
    created_today: number
    created_last_30_days: number
    handoff_rate_percent_last_30_days: number
    last_activity_at: string | null
  }
  handoffs: { unresolved: number }
  messages: { customer_today: number; total_today: number }
  proposals: { pending: number }
  first_response: {
    sample_size: number
    average_seconds: number | null
    median_seconds: number | null
  }
}

interface SupportOverviewRow {
  generated_at: string
  active_conversations: number
  waiting_for_team: number
  closed_conversations: number
  conversations_created_today: number
  conversations_created_last_30_days: number
  handoffs_created_last_30_days: number
  handoff_rate_percent_last_30_days: number
  last_activity_at: string | null
  unresolved_handoffs: number
  customer_messages_today: number
  total_messages_today: number
  pending_proposals: number
  first_response_sample_size: number
  first_response_average_seconds: number | null
  first_response_median_seconds: number | null
}

/**
 * One read-only aggregate snapshot. First response is the first admin
 * message after the customer's first message in conversations created
 * during the last 30 days; automated replies are excluded. This is an
 * operational metric, not an SLA promise. "Today" uses Africa/Cairo.
 */
export async function getSupportOverview(): Promise<SupportOverviewMetrics> {
  const row = await queryOne<SupportOverviewRow>(
    `WITH conversation_summary AS (
       SELECT
         COUNT(*) FILTER (WHERE status = 'active')::int AS active_conversations,
         COUNT(*) FILTER (WHERE status = 'handed_off')::int AS waiting_for_team,
         COUNT(*) FILTER (WHERE status = 'closed')::int AS closed_conversations,
         COUNT(*) FILTER (
           WHERE created_at >= (
             date_trunc('day', now() AT TIME ZONE 'Africa/Cairo')
             AT TIME ZONE 'Africa/Cairo'
           )
         )::int AS conversations_created_today,
         COUNT(*) FILTER (
           WHERE created_at >= now() - INTERVAL '30 days'
         )::int AS conversations_created_last_30_days,
         MAX(updated_at) AS last_activity_at
       FROM public.support_conversations
     ),
     handoff_summary AS (
       SELECT
         COUNT(*) FILTER (WHERE h.resolved_at IS NULL)::int AS unresolved_handoffs,
         COUNT(DISTINCT h.conversation_id) FILTER (
           WHERE h.created_at >= now() - INTERVAL '30 days'
             AND c.created_at >= now() - INTERVAL '30 days'
         )::int AS handoffs_created_last_30_days
       FROM public.support_handoffs h
       JOIN public.support_conversations c ON c.id = h.conversation_id
     ),
     message_summary AS (
       SELECT
         COUNT(*) FILTER (
           WHERE created_at >= (
             date_trunc('day', now() AT TIME ZONE 'Africa/Cairo')
             AT TIME ZONE 'Africa/Cairo'
           ) AND role = 'customer'
         )::int AS customer_messages_today,
         COUNT(*) FILTER (
           WHERE created_at >= (
             date_trunc('day', now() AT TIME ZONE 'Africa/Cairo')
             AT TIME ZONE 'Africa/Cairo'
           )
         )::int AS total_messages_today
       FROM public.support_messages
     ),
     proposal_summary AS (
       SELECT COUNT(*)::int AS pending_proposals
       FROM public.support_proposals
       WHERE status = 'pending'
     ),
     first_customer_per_conversation AS (
       SELECT
         c.id,
         MIN(m.created_at) AS first_customer_at
       FROM public.support_conversations c
       JOIN public.support_messages m ON m.conversation_id = c.id
       WHERE c.created_at >= now() - INTERVAL '30 days'
         AND m.created_at >= now() - INTERVAL '30 days'
         AND m.role = 'customer'
       GROUP BY c.id
     ),
     first_response_per_conversation AS (
       SELECT
         fc.id,
         fc.first_customer_at,
         MIN(m.created_at) FILTER (
           WHERE m.role = 'admin' AND m.created_at >= fc.first_customer_at
         ) AS first_admin_at
       FROM first_customer_per_conversation fc
       LEFT JOIN public.support_messages m ON m.conversation_id = fc.id
       GROUP BY fc.id, fc.first_customer_at
     ),
     response_summary AS (
       SELECT
         COUNT(*) FILTER (WHERE first_admin_at IS NOT NULL)::int
           AS first_response_sample_size,
         AVG(EXTRACT(EPOCH FROM (first_admin_at - first_customer_at)))
           FILTER (WHERE first_admin_at IS NOT NULL)::double precision
           AS first_response_average_seconds,
         PERCENTILE_CONT(0.5) WITHIN GROUP (
           ORDER BY EXTRACT(EPOCH FROM (first_admin_at - first_customer_at))
         ) FILTER (WHERE first_admin_at IS NOT NULL)
           AS first_response_median_seconds
       FROM first_response_per_conversation
     )
     SELECT
       now()::text AS generated_at,
       cs.active_conversations,
       cs.waiting_for_team,
       cs.closed_conversations,
       cs.conversations_created_today,
       cs.conversations_created_last_30_days,
       hs.handoffs_created_last_30_days,
       hs.unresolved_handoffs,
       ms.customer_messages_today,
       ms.total_messages_today,
       ps.pending_proposals,
       rs.first_response_sample_size,
       rs.first_response_average_seconds,
       rs.first_response_median_seconds,
       cs.last_activity_at,
       CASE
         WHEN cs.conversations_created_last_30_days = 0 THEN 0::double precision
         ELSE ROUND(
           100.0 * hs.handoffs_created_last_30_days
           / cs.conversations_created_last_30_days,
           1
         )::double precision
       END AS handoff_rate_percent_last_30_days
     FROM conversation_summary cs
     CROSS JOIN handoff_summary hs
     CROSS JOIN message_summary ms
     CROSS JOIN proposal_summary ps
     CROSS JOIN response_summary rs`,
  )

  if (!row) throw new Error('تعذر تحميل مؤشرات خدمة العملاء')

  return {
    generated_at: row.generated_at,
    period_days: 30,
    conversations: {
      active: row.active_conversations,
      waiting_for_team: row.waiting_for_team,
      closed: row.closed_conversations,
      created_today: row.conversations_created_today,
      created_last_30_days: row.conversations_created_last_30_days,
      handoff_rate_percent_last_30_days: row.handoff_rate_percent_last_30_days,
      last_activity_at: row.last_activity_at,
    },
    handoffs: { unresolved: row.unresolved_handoffs },
    messages: {
      customer_today: row.customer_messages_today,
      total_today: row.total_messages_today,
    },
    proposals: { pending: row.pending_proposals },
    first_response: {
      sample_size: row.first_response_sample_size,
      average_seconds: row.first_response_average_seconds,
      median_seconds: row.first_response_median_seconds,
    },
  }
}

/** One order by the first characters of its id — only when the phone matches. */
export async function findOrderByIdPrefixAndPhone(
  prefix: string,
  phone: string,
): Promise<BrainOrder | null> {
  const orders = await query<{
    id: string
    customer_name: string
    customer_phone: string
    product_id: string | null
    quantity: number | null
    total_price: string | null
    status: string
    order_number: string | null
    payment_status: string | null
    payment_rejection_reason: string | null
    created_at: string
    product_name: string | null
  }>(
    `SELECT o.id, o.customer_name, o.customer_phone, o.product_id,
            o.quantity, o.total_price, o.status, o.order_number, o.payment_status,
            o.payment_rejection_reason, o.created_at, p.name AS product_name
       FROM public.orders o
       LEFT JOIN public.products p ON p.id = o.product_id
      WHERE o.customer_phone = $2 AND o.id::text LIKE $1
      ORDER BY o.created_at DESC LIMIT 1`,
    [`${prefix}%`, phone],
  )
  const row = orders[0]
  return row ? { ...row, total_price: toBrainPrice(row.total_price) } : null
}