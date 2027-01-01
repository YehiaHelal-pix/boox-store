import type { OrderItemSnapshot } from '@/types/database'

const ORDER_NOTE_PREFIX = 'BOOX_ORDER_V1:'

export interface OrderNoteMetadata {
  version: 1
  idempotency_key: string
  items: OrderItemSnapshot[]
  subtotal_cents: number
  discount_cents: number
  coupon_code: string | null
}

export function parseOrderNotes(notes: string | null): {
  metadata: OrderNoteMetadata | null
  customerNotes: string | null
} {
  if (!notes) return { metadata: null, customerNotes: null }

  const newlineIndex = notes.indexOf('\n')
  const firstLine = (newlineIndex === -1 ? notes : notes.slice(0, newlineIndex)).replace(/\r$/, '')
  if (!firstLine.startsWith(ORDER_NOTE_PREFIX)) {
    return { metadata: null, customerNotes: notes }
  }

  try {
    const parsed = JSON.parse(firstLine.slice(ORDER_NOTE_PREFIX.length)) as OrderNoteMetadata
    if (
      parsed.version !== 1 ||
      !Array.isArray(parsed.items) ||
      !Number.isSafeInteger(parsed.subtotal_cents) ||
      !Number.isSafeInteger(parsed.discount_cents)
    ) {
      return { metadata: null, customerNotes: notes }
    }

    const customerNotes = newlineIndex === -1 ? null : notes.slice(newlineIndex + 1).trim() || null
    return { metadata: parsed, customerNotes }
  } catch {
    return { metadata: null, customerNotes: notes }
  }
}

export function serializeOrderNotes(metadata: OrderNoteMetadata, customerNotes: string | null): string {
  return customerNotes
    ? `${ORDER_NOTE_PREFIX}${JSON.stringify(metadata)}\n${customerNotes}`
    : `${ORDER_NOTE_PREFIX}${JSON.stringify(metadata)}`
}
