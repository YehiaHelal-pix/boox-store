// Entity extraction for the deterministic Boox Store support engine.
//
// Phone numbers, order references, iPhone signatures, storage sizes and
// colours are extracted from Arabic, English and mixed-language messages.
// Product facts themselves always come from the live store database.

import { normalizeDigits, normalizeText } from './normalize'

export type ModelVariant = 'base' | 'pro' | 'pro_max' | 'plus' | 'mini' | 'se'

export interface ModelSignature {
  generation: number
  variant: ModelVariant
}

export interface ExtractedEntities {
  phone: string | null
  orderId: string | null
  orderIdPrefix: string | null
  orderNumber: string | null
  model: ModelSignature | null
  storage: string | null
  color: string | null
}

const EGYPTIAN_MOBILE = /(?:\+?20[\s-]?|0)?1(?:[\s-]?[0-9]){9}/
const ORDER_UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i
const ORDER_ID_PREFIX = /\b[0-9a-f]{8}\b/i
const STORAGE_PATTERN = /(\d+(?:\.\d+)?)\s*(gb|tb|giga(?:byte)?s?|tera(?:byte)?s?|جيجا(?:بايت)?|ج ب|تيرا(?:بايت)?)/i

const COLOR_ALIASES: ReadonlyArray<{ names: readonly string[]; canonical: string }> = [
  { names: ['اسود', 'black', 'space black'], canonical: 'أسود' },
  { names: ['ابيض', 'white', 'star white'], canonical: 'أبيض' },
  { names: ['فضي', 'silver'], canonical: 'فضي' },
  { names: ['ذهبي', 'gold'], canonical: 'ذهبي' },
  { names: ['جرافيت', 'graphite'], canonical: 'جرافيت' },
  { names: ['ازرق', 'blue', 'mist blue'], canonical: 'أزرق' },
  { names: ['اخضر', 'green', 'sage'], canonical: 'أخضر' },
  { names: ['بنفسجي', 'purple', 'violet', 'lavender'], canonical: 'بنفسجي' },
  { names: ['وردي', 'pink'], canonical: 'وردي' },
  { names: ['احمر', 'red'], canonical: 'أحمر' },
  { names: ['برغندي', 'عنابي', 'نبيتي', 'burgundy'], canonical: 'برغندي' },
  { names: ['جليدي', 'ثلجي', 'glacier', 'ice blue'], canonical: 'جليدي' },
  { names: ['تيتانيوم', 'titanium'], canonical: 'تيتانيوم' },
]

/** Extracts an Egyptian mobile and returns it as 01XXXXXXXXX. */
export function extractPhone(rawMessage: string): string | null {
  const match = normalizeDigits(rawMessage).match(EGYPTIAN_MOBILE)
  if (!match) return null
  const compact = match[0].replace(/\D/g, '')
  const local = compact.startsWith('20') ? compact.slice(2) : compact
  return local.length === 10 && local.startsWith('1') ? '0' + local : local
}

export function extractOrderId(rawMessage: string): string | null {
  const match = normalizeDigits(rawMessage).match(ORDER_UUID)
  return match ? match[0].toLowerCase() : null
}

export function extractOrderNumber(rawMessage: string): string | null {
  const match = normalizeDigits(rawMessage).match(/\bBX[-\s]?\d{4}\b/i)
  return match ? 'BX-' + match[0].replace(/\D/g, '') : null
}

export function extractOrderIdPrefix(rawMessage: string): string | null {
  const match = normalizeDigits(rawMessage).match(ORDER_ID_PREFIX)
  return match ? match[0].toLowerCase() : null
}

/** Understands "iPhone 18 Pro Max" and the common shorthand "18 برو ماكس". */
export function extractModel(rawMessage: string): ModelSignature | null {
  const normalized = normalizeText(rawMessage)
  const explicit = normalized.match(/(?:iphone|ايفون)\s*(\d{1,2})\b/)
  const shorthand = normalized.match(
    /(?:^|\s)(\d{1,2})\s+(برو\s*ماكس|pro\s*max|برو|pro|بلس|plus|ميني|mini|اس\s*اي|se)(?=\s|$)/i,
  )
  const generationText = explicit?.[1] ?? shorthand?.[1]
  if (!generationText) return null

  const generation = Number(generationText)
  if (!Number.isInteger(generation) || generation < 1 || generation > 99) return null

  const after = explicit
    ? normalized.slice((explicit.index ?? 0) + explicit[0].length)
    : shorthand?.[2] ?? ''

  const variant: ModelVariant = /برو\s*ماكس|pro\s*max/.test(after)
    ? 'pro_max'
    : /برو|pro\b/.test(after)
      ? 'pro'
      : /بلس|plus/.test(after)
        ? 'plus'
        : /ميني|mini/.test(after)
          ? 'mini'
          : /اس\s*اي|\bse\b/.test(after)
            ? 'se'
            : 'base'

  return { generation, variant }
}

export function signatureOfModel(model: string): ModelSignature | null {
  return extractModel(model)
}

export function sameModel(a: ModelSignature, b: ModelSignature): boolean {
  return a.generation === b.generation && a.variant === b.variant
}

/** "256GB", "٢٥٦ جيجا", "1TB", and "١ تيرا" share one canonical form. */
export function extractStorage(rawMessage: string): string | null {
  const match = normalizeDigits(rawMessage).match(STORAGE_PATTERN)
  if (!match) return null

  const amount = Number(match[1])
  const unit = match[2].toLowerCase()
  if (!Number.isFinite(amount) || amount <= 0) return null

  const isTb = unit.startsWith('tb') || unit.startsWith('tera') || unit.startsWith('تيرا')
  const isGb = unit.startsWith('gb') || unit.startsWith('giga') || unit.startsWith('جيجا') || unit === 'ج ب'
  if (isTb) return String(amount) + 'TB'
  if (isGb && amount === 1024) return '1TB'
  return isGb ? String(amount) + 'GB' : null
}

/** Matches against the store's live colour list before falling back to aliases. */
export function extractColor(rawMessage: string, dbColors: readonly string[]): string | null {
  const normalized = normalizeText(rawMessage)
  if (!normalized) return null

  for (const color of dbColors) {
    const normalizedColor = normalizeText(color)
    if (normalizedColor && normalized.includes(normalizedColor)) return color
  }

  for (const alias of COLOR_ALIASES) {
    if (alias.names.some((name) => normalized.includes(normalizeText(name)))) {
      const dbMatch = dbColors.find((color) => normalizeText(color) === normalizeText(alias.canonical))
      if (dbMatch) return dbMatch
    }
  }
  return null
}

export function extractEntities(rawMessage: string, dbColors: readonly string[]): ExtractedEntities {
  const orderId = extractOrderId(rawMessage)
  return {
    phone: extractPhone(rawMessage),
    orderId,
    orderIdPrefix: orderId ? null : extractOrderIdPrefix(rawMessage),
    orderNumber: extractOrderNumber(rawMessage),
    model: extractModel(rawMessage),
    storage: extractStorage(rawMessage),
    color: extractColor(rawMessage, dbColors),
  }
}

/** Newer customer messages win; older messages fill only missing fields. */
export function mergeEntities(current: ExtractedEntities, previous: readonly ExtractedEntities[]): ExtractedEntities {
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
