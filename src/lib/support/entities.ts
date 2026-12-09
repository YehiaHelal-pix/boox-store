// Entity extraction for the in-house support brain.
//
// Everything a customer types that the brain must understand as data —
// phones, order numbers, iPhone models, storage sizes, colors — is
// pulled out of the message here, in normalized form, so the brain
// itself only ever works with typed entities. Numbers are understood
// in Western and Arabic-Indic digits (see normalizeDigits).
//
// Model matching is signature-based, not a hardcoded model list: the
// message yields a (generation, variant) signature — e.g. (18, 'pro_max')
// from "ايفون ١٨ برو ماكس" or "iphone 18 pro max" — and the signature
// is matched against the models that actually exist in the products
// table. A model the shop does not sell can never be invented.

import { normalizeDigits, normalizeText } from '@/lib/support/normalize'

export type ModelVariant = 'base' | 'pro' | 'pro_max' | 'plus' | 'mini' | 'se'

export interface ModelSignature {
  /** iPhone generation, e.g. 18 for "iPhone 18 Pro Max". */
  generation: number
  variant: ModelVariant
}

export interface ExtractedEntities {
  /** Egyptian mobile in local form (01XXXXXXXXX), or null. */
  phone: string | null
  /** Full order UUID, or null. */
  orderId: string | null
  /** First 8 hex chars of an order id, for prefix lookup, or null. */
  orderIdPrefix: string | null
  /** Public payment reference such as BX-0042. */
  orderNumber: string | null
  model: ModelSignature | null
  /** Normalized storage, e.g. '256GB' or '1TB', or null. */
  storage: string | null
  /** Normalized color name as written in the DB, or null. */
  color: string | null
}

const EGYPTIAN_MOBILE = /(?:\+?20|0)?1[0-9]{9}/

const ORDER_UUID =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i

const ORDER_ID_PREFIX = /\b[0-9a-f]{8}\b/i

const STORAGE_PATTERN = /(\d+(?:\.\d+)?)\s*(gb|tb|جيجا|جيجابايت|تيرا|تيرابايت)/i

const COLOR_ALIASES: ReadonlyArray<{ names: readonly string[]; canonical: string }> = [
  { names: ['اسود', 'black'], canonical: 'أسود' },
  { names: ['ابيض', 'white'], canonical: 'أبيض' },
  { names: ['فضي', 'silver'], canonical: 'فضي' },
  { names: ['ذهبي', 'gold'], canonical: 'ذهبي' },
  { names: ['جرافيت', 'graphite'], canonical: 'جرافيت' },
  { names: ['ازرق', 'blue'], canonical: 'أزرق' },
  { names: ['اخضر', 'green'], canonical: 'أخضر' },
  { names: ['بنفسجي', 'purple', 'violet'], canonical: 'بنفسجي' },
  { names: ['وردي', 'pink'], canonical: 'وردي' },
  { names: ['احمر', 'red'], canonical: 'أحمر' },
  { names: ['تيتانيوم', 'titanium'], canonical: 'تيتانيوم' },
]

/**
 * Extracts an Egyptian mobile number and returns it in local form
 * (01XXXXXXXXX). Accepts +20, 20, 0 or bare 1XXXXXXXXX prefixes and
 * Arabic-Indic digits.
 */
export function extractPhone(rawMessage: string): string | null {
  const digits = normalizeDigits(rawMessage)
  const match = digits.match(EGYPTIAN_MOBILE)
  if (!match) return null
  const compact = match[0].replace(/\D/g, '')
  const local = compact.startsWith('20') ? compact.slice(2) : compact
  return local.length === 10 && local.startsWith('1') ? `0${local}` : local
}

/** Extracts a full order UUID from the message, if the customer pasted one. */
export function extractOrderId(rawMessage: string): string | null {
  const match = normalizeDigits(rawMessage).match(ORDER_UUID)
  return match ? match[0].toLowerCase() : null
}

export function extractOrderNumber(rawMessage: string): string | null {
  const match = normalizeDigits(rawMessage).match(/\bBX[-\s]?\d{4}\b/i)
  return match ? `BX-${match[0].replace(/\D/g, '')}` : null
}

/**
 * Extracts a short order reference (exactly 8 hex chars, the first
 * segment of a UUID) for prefix lookup against order ids. Only used
 * when no full UUID is present, and only when the message is about an
 * order — the caller decides that. The word boundary keeps phone
 * numbers (11 digits, no boundary inside) from matching as a prefix.
 */
export function extractOrderIdPrefix(rawMessage: string): string | null {
  const digits = normalizeDigits(rawMessage)
  const match = digits.match(ORDER_ID_PREFIX)
  if (!match) return null
  return match[0].toLowerCase()
}

/**
 * Parses an iPhone model signature from the message: generation number
 * plus variant words in Arabic or English. "برو ماكس" / "pro max" →
 * pro_max, "برو" / "pro" → pro, "بلس" / "plus" → plus,
 * "ميني" / "mini" → mini, "اس اي" / "se" → se, bare number → base.
 * Returns null when no generation number is present.
 */
export function extractModel(rawMessage: string): ModelSignature | null {
  const normalized = normalizeText(rawMessage)
  const match = normalized.match(/(?:iphone|ايفون)\s*(\d{1,2})\b/)
  if (!match) return null

  const generation = Number(match[1])
  if (!Number.isInteger(generation) || generation < 1 || generation > 99) return null

  const after = normalized.slice((match.index ?? 0) + match[0].length)
  const variant: ModelVariant = /برو ماكس|pro\s*max/.test(after)
    ? 'pro_max'
    : /برو|pro\b/.test(after)
      ? 'pro'
      : /بلس|plus/.test(after)
        ? 'plus'
        : /ميني|mini/.test(after)
          ? 'mini'
          : /اس اي|\bse\b/.test(after)
            ? 'se'
            : 'base'

  return { generation, variant }
}

/**
 * Normalizes a DB model name ("iPhone 18 Pro Max") to the same
 * signature shape so a customer's signature can be matched against
 * the models the shop actually sells.
 */
export function signatureOfModel(model: string): ModelSignature | null {
  return extractModel(model)
}

/** True when two signatures describe the same model. */
export function sameModel(a: ModelSignature, b: ModelSignature): boolean {
  return a.generation === b.generation && a.variant === b.variant
}

/**
 * Extracts a storage size: "256GB", "٢٥٦ جيجا", "1TB", "١ تيرا".
 * "1024GB" normalizes to "1TB"; whole terabytes stay "1TB"/"2TB".
 */
export function extractStorage(rawMessage: string): string | null {
  const digits = normalizeDigits(rawMessage)
  const match = digits.match(STORAGE_PATTERN)
  if (!match) return null

  const amount = Number(match[1])
  const unit = match[2].toLowerCase()
  if (!Number.isFinite(amount) || amount <= 0) return null

  const isTb = unit === 'tb' || unit === 'تيرا' || unit === 'تيرابايت'
  if (isTb) return `${trimNumber(amount)}TB`
  if (amount === 1024) return '1TB'
  return `${trimNumber(amount)}GB`
}

function trimNumber(amount: number): string {
  return Number.isInteger(amount) ? String(amount) : String(amount)
}

/**
 * Extracts a color by matching the message against the colors the shop
 * actually sells (DB values), with Arabic/English aliases as a bridge.
 * Returns the DB color value that matched, or null.
 */
export function extractColor(rawMessage: string, dbColors: readonly string[]): string | null {
  const normalized = normalizeText(rawMessage)
  if (!normalized) return null

  for (const color of dbColors) {
    const normalizedColor = normalizeText(color)
    if (normalizedColor && normalized.includes(normalizedColor)) return color
  }

  for (const alias of COLOR_ALIASES) {
    if (alias.names.some((name) => normalized.includes(normalizeText(name)))) {
      const dbMatch = dbColors.find(
        (color) => normalizeText(color) === normalizeText(alias.canonical),
      )
      if (dbMatch) return dbMatch
    }
  }

  return null
}

/** Extracts every entity at once. `dbColors` come from the products table. */
export function extractEntities(
  rawMessage: string,
  dbColors: readonly string[],
): ExtractedEntities {
  return {
    phone: extractPhone(rawMessage),
    orderId: extractOrderId(rawMessage),
    orderIdPrefix: extractOrderId(rawMessage) ? null : extractOrderIdPrefix(rawMessage),
    orderNumber: extractOrderNumber(rawMessage),
    model: extractModel(rawMessage),
    storage: extractStorage(rawMessage),
    color: extractColor(rawMessage, dbColors),
  }
}

/**
 * Merges entities from the conversation history into the current ones:
 * the newest message wins per field, so a follow-up like "وكام سعره؟"
 * still knows the model from two messages ago.
 */
export function mergeEntities(
  current: ExtractedEntities,
  previous: readonly ExtractedEntities[],
): ExtractedEntities {
  const merged: ExtractedEntities = { ...current }
  for (const older of [...previous].reverse()) {
    if (!merged.phone && older.phone) merged.phone = older.phone
    if (!merged.orderId && older.orderId) merged.orderId = older.orderId
    if (!merged.orderIdPrefix && older.orderIdPrefix) merged.orderIdPrefix = older.orderIdPrefix
    if (!merged.orderNumber && older.orderNumber) merged.orderNumber = older.orderNumber
    if (!merged.model && older.model) merged.model = older.model
    if (!merged.storage && older.storage) merged.storage = older.storage
    if (!merged.color && older.color) merged.color = older.color
  }
  return merged
}
