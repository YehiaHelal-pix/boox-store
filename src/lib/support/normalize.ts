// Text normalization for the in-house support brain.
//
// One place for every text-shape rule so intent matching, entity
// extraction and proposal dedupe all see the same normalized form:
//  - Arabic-Indic (٠١٢٣٤٥٦٧٨٩) and Extended Arabic-Indic (۰۱۲۳۴۵۶۷۸۹)
//    digits become Western digits (0123456789).
//  - Arabic letter variants collapse (أ/إ/آ → ا, ة → ه, ى → ي, ؤ → و,
//    ئ → ي) and diacritics (tashkeel) are stripped, so any dialect
//    spelling of a word matches the same trigger.
//  - Latin text is lowercased; punctuation is replaced by spaces.

const ARABIC_INDIC_DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
}

const ARABIC_LETTER_VARIANTS: Record<string, string> = {
  'أ': 'ا',
  'إ': 'ا',
  'آ': 'ا',
  'ة': 'ه',
  'ى': 'ي',
  'ؤ': 'و',
  'ئ': 'ي',
}

const TASHKEEL = /[\u064B-\u0652\u0670\u0640]/g
const PUNCTUATION = /[^\p{L}\p{N}\s]/gu

/** Western (0-9) and Arabic-Indic digits all become Western digits. */
export function normalizeDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_INDIC_DIGITS[digit] ?? digit)
}

/**
 * Full normalization for matching: digits, letter variants, tashkeel,
 * case, punctuation and whitespace. Two messages that differ only in
 * dialect spelling, digits or punctuation normalize to the same text.
 */
export function normalizeText(value: string): string {
  return normalizeDigits(value)
    .toLowerCase()
    .replace(TASHKEEL, '')
    .replace(/[أإآةىؤئ]/g, (letter) => ARABIC_LETTER_VARIANTS[letter] ?? letter)
    .replace(PUNCTUATION, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** True when the text contains any Arabic letter. */
export function hasArabic(value: string): boolean {
  return /[\u0600-\u06FF]/.test(value)
}

/**
 * The reply language follows the customer's message: Arabic when the
 * message has any Arabic letter, English otherwise. Mixed
 * Arabic/English in one message answers in Arabic, because the
 * customer is writing to an Egyptian shop.
 */
export function detectLanguage(value: string): 'ar' | 'en' {
  return hasArabic(value) ? 'ar' : 'en'
}

/**
 * A stable key for dedupe: the normalized text with every number
 * replaced by '#', so "بكام الايفون 18" and "بكام الايفون 16" collapse
 * to one proposal instead of one row per model number.
 */
export function normalizePhraseKey(value: string): string {
  return normalizeText(value).replace(/\d+/g, '#')
}
