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

import { normalizeDigits } from './normalize'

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
    ? 'تمام، وصلت رسالتك لفريق المتجر ومعاهم تفاصيل المحادثة. أول ما يكون عندهم رد هتلاقيه هنا، أو كلّمهم على واتساب: https://wa.me/201113614021'
    : 'Your message is with the store team, together with the conversation details. Their reply will appear here when they respond, or message them on WhatsApp: https://wa.me/201113614021'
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

/**
 * The only products whose price the brain may quote: new, real entered
 * price, not hidden/on-inquiry, and actually available. An
 * is_available=false row's price is never quoted.
 */
export function isQuotablePrice(product: {
  condition: string | null
  price: number | null
  price_on_inquiry: boolean | null
  price_hidden: boolean | null
  is_available: boolean | null
}): boolean {
  return (
    product.condition === 'new' &&
    product.price !== null &&
    product.price > 0 &&
    !product.price_on_inquiry &&
    product.price_hidden !== true &&
    product.is_available !== false
  )
}

/**
 * Honest degraded-mode wording: when nothing was persisted, the
 * closing line says plainly that the chat is not saved and no handoff
 * happened, and any sentence in the brain reply claiming the team
 * received/was handed the request is rewritten — the customer never
 * reads "حوّلت طلبك" and then a denial. The owner-locked
 * activation-lock reply stays exactly its two lines; the client
 * shows the not-saved banner + WhatsApp link around it instead.
 */
const HANDOFF_CLAIMS: Array<[RegExp, string]> = [
  [/حوّلت طلبك لفريق المتجر/g, 'تقدر تكلّم فريق المتجر على واتساب'],
  [/حوّلت سؤالك لفريق المتجر علشان يراجعوا طلبك/g, 'تقدر تسأل فريق المتجر على واتساب علشان يراجعوا طلبك'],
  [/حوّلت المحادثة لفريق المتجر علشان يتابع معاك\. كل التفاصيل اللي كتبتها ظاهرة لهم،?/g, 'تقدر تتابع مع فريق المتجر على واتساب.'],
  [/وصلت رسالتك لفريق المتجر ومعاهم تفاصيل المحادثة\. أول ما يكون عندهم رد هتلاقيه هنا،?/g, 'رسالتك لسه ما وصلتش لفريق المتجر.'],
  [/تمام، سجلت تفاصيل العطل وحولتها لفريق الصيانة\./g, 'تفاصيل العطل لسه ما اتسجلتش عند فريق الصيانة.'],
  [/حولت طلبك ليهم، وهيردوا عليك بالمدة والشروط\./g, 'اسأل الإدارة على واتساب وهيردوا عليك بالمدة والشروط.'],
  [/تفاصيل الضمان للجهاز ده بتتأكد من الإدارة\./g, 'تفاصيل الضمان للجهاز ده بتتأكد من الإدارة على واتساب.'],
  [/وصلت سؤالك لفريق المتجر بكل تفاصيله علشان يراجعوه ويردوا عليك\./g, 'كلّم فريق المتجر على واتساب علشان يراجعوه ويردوا عليك.'],
  [/ووصلت سؤالك لفريق المتجر علشان يراجعوه\./g, 'وكلّم فريق المتجر على واتساب علشان يراجعوه.'],
  [/وصلت سؤالك للإدارة بكل تفاصيله، وهيكملوا معاك هنا\./g, 'كلّم الإدارة على واتساب وهيكملوا معاك.'],
  [/وصلت طلبك للإدارة علشان تراجع إمكانية الخصم على النسخة اللي بتسأل عنها\./g, 'كلّم الإدارة على واتساب علشان تراجع إمكانية الخصم على النسخة اللي بتسأل عنها.'],
  [/تمام، وصلت تفاصيل جهازك لفريق الاستبدال\./g, 'ابعت تفاصيل جهازك لفريق الاستبدال على واتساب.'],
  [/I've passed your question to the store team so they can check it and get back to you\./g, 'Message the store team on WhatsApp so they can check it and get back to you.'],
  [/I've passed your question to the store team to review\./g, 'message the store team on WhatsApp to review it.'],
  [/I have passed your request to the store team for review\./g, 'Message the store team on WhatsApp for review.'],
  [/Your request is with the store team, and they can continue here\./g, 'Message the store team on WhatsApp to continue.'],
  [/I have passed your request to them to review the configuration you asked about\./g, 'Message them on WhatsApp to review the configuration you asked about.'],
  [/I have recorded the issue and passed it to the repair team\./g, 'The issue is not recorded with the repair team yet — send it on WhatsApp.'],
  [/I have passed your device details to the trade-in team\./g, 'Send your device details to the trade-in team on WhatsApp.'],
  [/I have passed your request to them, and they will reply with the duration and terms\./g, 'Message them on WhatsApp and they will reply with the duration and terms.'],
  [/I've handed the conversation to the store team\. They can see the details you've shared,?/g, 'You can continue with the store team on WhatsApp.'],
  [/Your message is with the store team, together with the conversation details\. Their reply will appear here when they respond,?/g, 'Your message has not reached the store team yet.'],
  // Catalog quote handoff (brain.ts quoteHandoffReply, English).
  [/so I passed your request to the team — or request a quote on WhatsApp:/g, 'so request a quote from the team on WhatsApp:'],
  // Generic English safety net: no degraded reply may claim a
  // handoff/recording that did not happen, whatever the template.
  [/\bI(?:'ve| have)? (?:passed|handed|forwarded|sent) (?:your|the) (?:question|request|details|conversation|message)[^.]*\./g, 'Message the store team on WhatsApp so they can help.'],
  [/\bI have recorded[^.]*\./g, 'This is not recorded with the store yet — send it on WhatsApp.'],
  [/\bYour (?:request|message) is with the (?:store )?team[^.]*\./g, 'Message the store team on WhatsApp to continue.'],
]

export function degradedReply(reply: string, language: 'ar' | 'en', intent: string | null): string {
  if (intent === 'activation_lock') return reply
  const note =
    language === 'ar'
      ? 'ملحوظة: المحادثة دي مش محفوظة عند المتجر لسه ومفيش تحويل حصل — كلّم فريق المتجر على واتساب من الزر الأخضر.'
      : 'Note: this chat is not saved with the store yet and no handoff happened — message the store team on WhatsApp with the green button.'
  let honest = reply
  for (const [claim, replacement] of HANDOFF_CLAIMS) {
    honest = honest.replace(claim, replacement)
  }
  honest = honest.replace(/:?\s*https:\/\/wa\.me\/\S+/g, '')
  return `${honest}\n${note}`
}
