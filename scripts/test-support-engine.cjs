'use strict'

const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')

const root = resolve(__dirname, '..')
const output = mkdtempSync(join(tmpdir(), 'boox-support-tests-'))

try {
  execFileSync(process.execPath, [
    join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
    '--target', 'ES2020',
    '--module', 'commonjs',
    '--moduleResolution', 'node',
    '--strict',
    '--skipLibCheck',
    '--outDir', output,
    'src/lib/support/normalize.ts',
    'src/lib/support/entities.ts',
    'src/lib/support/intents.ts',
  ], { cwd: root, stdio: 'inherit' })

  const normalize = require(join(output, 'normalize.js'))
  const entities = require(join(output, 'entities.js'))
  const intents = require(join(output, 'intents.js'))

  const tests = [
    ['Arabic and Persian digits normalize', () => {
      assert.equal(normalize.normalizeDigits('١٢٣٤٥٦٧٨٩٠ ۱۲۳'), '1234567890 123')
    }],
    ['Arabic letter variants and elongated chat spelling normalize', () => {
      assert.equal(normalize.normalizeText('السععععر  آيفون ١٨'), 'السعر ايفون 18')
      assert.equal(normalize.normalizeText('بكاااام؟'), 'بكام')
    }],
    ['Arabic prefixes and suffixes match a trigger', () => {
      assert.equal(normalize.containsPhrase('والسعر كام؟', 'سعر'), true)
      assert.equal(normalize.containsPhrase('سعره كام', 'سعر'), true)
    }],
    ['English intent matching uses word boundaries', () => {
      assert.equal(normalize.containsPhrase('this phone is nice', 'hi'), false)
      assert.equal(normalize.containsPhrase('this phone price', 'price'), true)
    }],
    ['Numeric-only follow-up retains the previous language', () => {
      assert.equal(normalize.detectLanguage('256', 'en'), 'en')
      assert.equal(normalize.detectLanguage('٢٥٦', 'ar'), 'ar')
      assert.equal(normalize.detectLanguage('how much?', 'ar'), 'en')
      assert.equal(normalize.detectLanguage('بكام؟', 'en'), 'ar')
    }],
    ['Egyptian phone numbers accept country code and separators', () => {
      assert.equal(entities.extractPhone('رقمي +20 10 1234 5678'), '01012345678')
      assert.equal(entities.extractPhone('010-1234-5678'), '01012345678')
    }],
    ['Order reference accepts Arabic-Indic digits', () => {
      assert.equal(entities.extractOrderNumber('رقم الطلب BX-١٢٣٤'), 'BX-1234')
    }],
    ['iPhone model accepts English and Egyptian shorthand', () => {
      assert.deepEqual(entities.extractModel('iPhone 18 Pro Max 256GB'), { generation: 18, variant: 'pro_max' })
      assert.deepEqual(entities.extractModel('١٨ برو ماكس ٢٥٦ جيجا'), { generation: 18, variant: 'pro_max' })
      assert.deepEqual(entities.extractModel('18 برو'), { generation: 18, variant: 'pro' })
    }],
    ['Storage accepts Arabic and English units', () => {
      assert.equal(entities.extractStorage('٢٥٦ جيجا'), '256GB')
      assert.equal(entities.extractStorage('1 TB'), '1TB')
      assert.equal(entities.extractStorage('1024 GB'), '1TB')
    }],
    ['Official Boox colour aliases are recognized', () => {
      assert.equal(entities.extractColor('عايز اللون البرغندي', ['برغندي']), 'برغندي')
      assert.equal(entities.extractColor('glacier finish', ['جليدي']), 'جليدي')
    }],
    ['Egyptian price, discount, repair and human intents are distinct', () => {
      assert.equal(intents.detectIntent('بكام الجهاز ده؟')?.intent, 'price_inquiry')
      assert.equal(intents.detectIntent('كام آخره؟')?.intent, 'price_negotiation')
      assert.equal(intents.detectIntent('الموبايل مش بيفتح')?.intent, 'repair')
      assert.equal(intents.detectIntent('عايز أكلم موظف')?.intent, 'human')
      assert.equal(intents.detectIntent('مساء الفل')?.intent, 'greeting')
    }],
    ['Activation lock and shop address intents are distinct', () => {
      assert.equal(intents.detectIntent('عايز ازالة قفل التنشيط')?.intent, 'activation_lock')
      assert.equal(intents.detectIntent('قفل الايكلاود')?.intent, 'activation_lock')
      assert.equal(intents.detectIntent('عنوان المحل فين؟')?.intent, 'shop_address')
      assert.equal(intents.detectIntent('فين المحل؟')?.intent, 'shop_address')
      assert.equal(intents.detectIntent('where are you located?')?.intent, 'shop_address')
    }],
    ['English intent coverage works', () => {
      assert.equal(intents.detectIntent('How much is the phone?')?.intent, 'price_inquiry')
      assert.equal(intents.detectIntent('Do you deliver?')?.intent, 'delivery')
      assert.equal(intents.detectIntent('I need a repair')?.intent, 'repair')
    }],
  ]

  for (const [name, test] of tests) {
    test()
    process.stdout.write('PASS ' + name + '\n')
  }
  process.stdout.write('\n' + tests.length + ' support-engine tests passed.\n')
} finally {
  rmSync(output, { recursive: true, force: true })
}
