// Hard guardrails for the in-house support brain.
//
// The brain composes replies only from templates filled with values
// read from the database or admin settings. This module enforces that
// at runtime, so a bug in a template can never leak an invented price,
// stock level, promise or date into a reply:
//
//  - Every number the reply is allowed to contain must be registered
//    up front (a real price, a real stock count, a real order total,
//    a phone number from settings, ...). `verifyReplyNumbers` scans
//    the finished reply for digit groups and rejects the reply when
//    any number is not in the allowed set.
//  - A rejected reply never reaches the customer: the caller replaces
//    it with the safe handoff reply.
//  - Money and commitment are never decided by the brain: `MONEY_INTENTS`
//    always hand off to the admin.

import { normalizeDigits } from '@/lib/support/normalize'

/**
 * Intents that touch money or a commitment: always hand off, never
 * answer. Single source of truth for the rule — the brain narrows on
 * it via isMoneyIntent, so a new money intent added here is forced
 * through the handoff path by the type system.
 */
export const MONEY_INTENTS = ['installments', 'trade_in', 'price_negotiation'] as const
export type MoneyIntent = (typeof MONEY_INTENTS)[number]

export function isMoneyIntent(intent: string): intent is MoneyIntent {
  return MONEY_INTENTS.some((moneyIntent) => moneyIntent === intent)
}

/** The safe reply used whenever a guardrail trips or the brain is unsure. */
export function handoffReply(language: 'ar' | 'en'): string {
  return language === 'ar'
    ? 'تمام، وصلت رسالتك لفريق المتجر ومعاهم تفاصيل المحادثة. أول ما يكون عندهم رد هتلاقيه هنا.'
    : 'Your message is with the store team, together with the conversation details. Their reply will appear here when they respond.'
}

/**
 * Verifies that every number in `reply` is in `allowedNumbers`.
 * Numbers are compared as values after digit normalization, so
 * Arabic-Indic digits in the reply count the same as Western ones.
 * Thousands-grouped numbers ("45,000") count as one number.
 * Returns true only when the reply contains no unregistered number.
 *
 * NOTE: phone numbers and order ids are long digit groups; pass them
 * through `allowedNumbers` as their numeric value only when the reply
 * is supposed to contain them — otherwise keep them out of replies.
 */
export function verifyReplyNumbers(reply: string, allowedNumbers: readonly number[]): boolean {
  const allowed = new Set(allowedNumbers.map((n) => String(n)))
  const found =
    normalizeDigits(reply).match(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g) ?? []
  return found.every((digits) => allowed.has(trimLeadingZeros(digits.replace(/,/g, ''))))
}

function trimLeadingZeros(digits: string): string {
  const [whole, fraction] = digits.split('.')
  const trimmed = (whole ?? '').replace(/^0+(?=\d)/, '')
  return fraction === undefined ? trimmed : `${trimmed}.${fraction}`
}

/**
 * Formats a price for a reply: Arabic locale grouping with the
 * currency word, e.g. 45000 → "45,000 جنيه". English replies use the
 * same digits with "EGP".
 */
export function formatPrice(amount: number, language: 'ar' | 'en'): string {
  const grouped = amount.toLocaleString('en-US')
  return language === 'ar' ? `${grouped} جنيه` : `${grouped} EGP`
}

/**
 * Fills `{placeholder}` slots in a template from `values`. Unknown
 * placeholders are left untouched so a missing value is visible in
 * review instead of silently becoming an empty string — and a template
 * that still contains an unfilled placeholder must never be sent: the
 * caller checks with `hasUnfilledPlaceholders` first.
 */
export function fillTemplate(
  template: string,
  values: Readonly<Record<string, string>>,
): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in values ? values[key] : whole,
  )
}

/** True when the template still has an unfilled `{placeholder}`. */
export function hasUnfilledPlaceholders(text: string): boolean {
  return /\{\w+\}/.test(text)
}
