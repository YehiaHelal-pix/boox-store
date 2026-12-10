// Text normalization for the deterministic Boox Store support engine.
//
// The same canonical form is used by intent matching, entity extraction,
// knowledge triggers and admin-approved learning. No model or remote API
// is involved: this is predictable, testable text processing.

const ARABIC_INDIC_DIGITS: Readonly<Record<string, string>> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
}

const ARABIC_LETTER_VARIANTS: Readonly<Record<string, string>> = {
  'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ة': 'ه',
  'ى': 'ي', 'ؤ': 'و', 'ئ': 'ي',
}

const TASHKEEL = /[\u064B-\u0652\u0670\u0640]/g
const PUNCTUATION = /[^\p{L}\p{N}\s]/gu
const ARABIC_LETTER = /^[\u0621-\u064A]+$/u
const ENGLISH_LETTER = /^[a-z]+$/i
const ARABIC_PREFIXES = ['وال', 'فال', 'بال', 'كال', 'لل', 'ال', 'و', 'ف', 'ب', 'ك', 'ل'] as const
const ARABIC_SUFFIXES = ['هما', 'هم', 'هن', 'ها', 'كم', 'كن', 'نا', 'ه', 'ك', 'ي', 'ون', 'ين', 'ات'] as const

export function normalizeDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (digit) => ARABIC_INDIC_DIGITS[digit] ?? digit)
}

/** Canonical form for matching; the customer's original message is retained. */
export function normalizeText(value: string): string {
  return normalizeDigits(value)
    .toLowerCase()
    .replace(TASHKEEL, '')
    .replace(/[أإآةىؤئ]/g, (letter) => ARABIC_LETTER_VARIANTS[letter] ?? letter)
    // "بكاااام" -> "بكام", "السععععر" -> "السعر".
    .replace(/([\u0621-\u064A])\1{2,}/gu, '$1')
    .replace(PUNCTUATION, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function arabicTokenForms(token: string): Set<string> {
  const forms = new Set<string>([token])
  let current = token

  // Remove at most two common attached prefixes without over-stemming.
  for (let count = 0; count < 2; count += 1) {
    const prefix = ARABIC_PREFIXES.find((item) => current.startsWith(item) && current.length - item.length >= 3)
    if (!prefix) break
    current = current.slice(prefix.length)
    forms.add(current)
  }

  for (const suffix of ARABIC_SUFFIXES) {
    if (token.endsWith(suffix) && token.length - suffix.length >= 3) forms.add(token.slice(0, -suffix.length))
    if (current.endsWith(suffix) && current.length - suffix.length >= 3) forms.add(current.slice(0, -suffix.length))
  }
  return forms
}

function tokensEquivalent(actual: string, expected: string): boolean {
  if (actual === expected) return true

  if (ARABIC_LETTER.test(actual) && ARABIC_LETTER.test(expected)) {
    const actualForms = arabicTokenForms(actual)
    const expectedForms = arabicTokenForms(expected)
    for (const form of actualForms) {
      if (expectedForms.has(form)) return true
      if (form.length >= 3 && expected.startsWith(form) && expected.length - form.length <= 2) return true
      if (expected.length >= 3 && form.startsWith(expected) && form.length - expected.length <= 2) return true
    }
    return false
  }

  if (ENGLISH_LETTER.test(actual) && ENGLISH_LETTER.test(expected)) {
    if (expected.length >= 4 && actual.startsWith(expected) && actual.length - expected.length <= 2) return true
    if (actual.length >= 4 && expected.startsWith(actual) && expected.length - actual.length <= 2) return true
  }
  return false
}

/**
 * Matches a phrase as complete words with limited dialect/inflection
 * tolerance. "hi" therefore cannot match inside "this".
 */
export function containsPhrase(rawText: string, rawPhrase: string): boolean {
  const text = normalizeText(rawText).split(' ').filter(Boolean)
  const phrase = normalizeText(rawPhrase).split(' ').filter(Boolean)
  if (phrase.length === 0 || phrase.length > text.length) return false

  for (let start = 0; start <= text.length - phrase.length; start += 1) {
    let matches = true
    for (let offset = 0; offset < phrase.length; offset += 1) {
      if (!tokensEquivalent(text[start + offset], phrase[offset])) {
        matches = false
        break
      }
    }
    if (matches) return true
  }
  return false
}

export function hasArabic(value: string): boolean {
  return /[\u0600-\u06FF]/.test(value)
}

/** Numeric-only messages retain the language of the current conversation. */
export function detectLanguage(value: string, fallback: 'ar' | 'en' = 'ar'): 'ar' | 'en' {
  if (hasArabic(value)) return 'ar'
  if (/[a-z]/i.test(value)) return 'en'
  return fallback
}

export function normalizePhraseKey(value: string): string {
  return normalizeText(value).replace(/\d+/g, '#')
}
