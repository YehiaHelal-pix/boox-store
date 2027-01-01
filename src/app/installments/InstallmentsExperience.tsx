'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowUpLeft, BadgeCheck, Check, CreditCard, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import styles from './InstallmentsExperience.module.css'

type StoreProduct = {
  id: string
  name: string
  is_visible?: boolean | null
  is_available?: boolean | null
}

type LeadResponse = {
  success?: boolean
  lead_number?: string
  message?: string
  error?: string
}

const BANKS = [
  { id: 'nbe', ar: 'البنك الأهلي المصري', en: 'National Bank of Egypt', short: 'NBE', tone: 'nbe' },
  { id: 'banque_misr', ar: 'بنك مصر', en: 'Banque Misr', short: 'BM', tone: 'misr' },
  { id: 'cib', ar: 'التجاري الدولي', en: 'CIB', short: 'CIB', tone: 'cib' },
  { id: 'qnb', ar: 'قطر الوطني', en: 'QNB', short: 'QNB', tone: 'qnb' },
  { id: 'banque_du_caire', ar: 'بنك القاهرة', en: 'Banque du Caire', short: 'BDC', tone: 'cairo' },
  { id: 'alexbank', ar: 'بنك الإسكندرية', en: 'AlexBank', short: 'ALEX', tone: 'alex' },
] as const

const TENORS = [6, 9, 12, 18, 24, 36] as const

function getApiMessage(data: LeadResponse, fallback: string): string {
  return typeof data.message === 'string' ? data.message : typeof data.error === 'string' ? data.error : fallback
}

export default function InstallmentsExperience() {
  const language = useSiteLanguage()
  const en = language === 'en'
  const [products, setProducts] = useState<StoreProduct[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [productId, setProductId] = useState('')
  const [issuer, setIssuer] = useState('')
  const [tenor, setTenor] = useState('')
  const [message, setMessage] = useState('')
  const [consent, setConsent] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string; reference?: string } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/products', { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return []
        const data: unknown = await response.json()
        return Array.isArray(data) ? data as StoreProduct[] : []
      })
      .then((rows) => setProducts(rows.filter((item) => item.is_visible !== false && item.is_available !== false)))
      .catch(() => undefined)
      .finally(() => setLoadingProducts(false))
    return () => controller.abort()
  }, [])

  const bankOptions = useMemo(() => BANKS.map((bank) => ({
    ...bank,
    label: en ? bank.en : bank.ar,
  })), [en])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback(null)

    if (customerName.trim().length < 2) {
      setFeedback({ tone: 'error', text: en ? 'Enter your full name.' : 'اكتب اسمك بشكل صحيح.' })
      return
    }
    if (!/^01[0125]\d{8}$/.test(phone.replace(/\D/g, ''))) {
      setFeedback({ tone: 'error', text: en ? 'Enter a valid Egyptian mobile number.' : 'أدخل رقم موبايل مصري صحيح.' })
      return
    }
    if (!consent) {
      setFeedback({ tone: 'error', text: en ? 'Please agree to be contacted about this enquiry.' : 'وافق على تواصل المتجر معك بخصوص الاستفسار.' })
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/installments/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_phone: phone,
          product_id: productId || null,
          preferred_card_issuer: issuer || null,
          preferred_tenor_months: tenor ? Number(tenor) : null,
          customer_message: message.trim(),
          consent,
        }),
      })
      const data = await response.json() as LeadResponse
      if (!response.ok || !data.success || !data.lead_number) {
        throw new Error(getApiMessage(data, en ? 'Could not submit your enquiry.' : 'تعذّر تسجيل الاستفسار.'))
      }

      setFeedback({
        tone: 'success',
        text: data.message || (en ? 'Your enquiry has been received.' : 'تم استلام استفسارك.'),
        reference: data.lead_number,
      })
      setCustomerName('')
      setPhone('')
      setProductId('')
      setIssuer('')
      setTenor('')
      setMessage('')
      setConsent(false)
    } catch (error) {
      setFeedback({
        tone: 'error',
        text: error instanceof Error ? error.message : (en ? 'A temporary error occurred.' : 'حدث خطأ مؤقت. حاول مرة أخرى.'),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className={styles.page} dir={en ? 'ltr' : 'rtl'}>
      <div className={styles.ambient} aria-hidden="true" />

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}><Sparkles size={14} /> BOOX STORE / SMART PAYMENTS</span>
          <h1>
            {en ? <>Your next iPhone.<br /><span>Pay at your pace.</span></> : <>جهازك القادم،<br /><span>بخطة دفع أوضح.</span></>}
          </h1>
          <p>
            {en
              ? 'Tell us which purchase card you use. Our team will check what options can be confirmed for your device and bank.'
              : 'أخبرنا ببطاقة المشتريات التي تستخدمها، وسنراجع معك الخيارات التي يمكن تأكيدها لجهازك والبنك المصدر للبطاقة.'}
          </p>
          <div className={styles.heroActions}>
            <a href="#installment-enquiry" className={styles.primaryAction}>
              {en ? 'Ask about installments' : 'استفسر عن التقسيط'}
              {en ? <ArrowLeft size={17} /> : <ArrowUpLeft size={17} />}
            </a>
            <span className={styles.noCommitment}><ShieldCheck size={15} /> {en ? 'Enquiry first. No commitment.' : 'استفسار أولاً، دون أي التزام.'}</span>
          </div>
          <div className={styles.trustPoints}>
            <span><Check size={14} /> {en ? 'Clear follow-up' : 'متابعة واضحة'}</span>
            <span><Check size={14} /> {en ? 'No card details requested' : 'لا نطلب بيانات البطاقة'}</span>
            <span><Check size={14} /> {en ? 'Bank terms confirmed first' : 'تأكيد شروط البنك أولاً'}</span>
          </div>
        </div>

        <div className={styles.visual} aria-label={en ? 'Animated purchase card wallet illustration' : 'رسم متحرك لمحفظة بطاقات المشتريات'}>
          <div className={styles.visualGrid} aria-hidden="true" />
          <div className={styles.visualGlow} aria-hidden="true" />
          <div className={styles.cardStack}>
            {BANKS.map((bank, index) => (
              <div
                key={bank.id}
                className={[styles.bankCard, styles[bank.tone], styles['cardPosition' + (index + 1)]].join(' ')}
              >
                <div className={styles.cardTop}>
                  <span className={styles.cardBank}>{en ? bank.en : bank.ar}</span>
                  <span className={styles.cardMark}>{bank.short}</span>
                </div>
                <div className={styles.cardChip}><span /></div>
                <div className={styles.cardNumber}>•••• &nbsp; •••• &nbsp; •••• &nbsp; ••••</div>
                <div className={styles.cardBottom}>
                  <span>BOOX MEMBER</span>
                  <span className={styles.cardNetwork}>VISA&nbsp; / &nbsp;MC</span>
                </div>
              </div>
            ))}
          </div>
          <div className={styles.walletPocket}>
            <span className={styles.walletStitch} />
            <span className={styles.walletNotch} />
            <span className={styles.walletBrand}>BOOX STORE</span>
          </div>
          <div className={styles.visualCaption}>
            <CreditCard size={14} />
            <span>{en ? 'Purchase card visual' : 'بطاقات المشتريات'}</span>
          </div>
        </div>
      </section>

      <section className={styles.bankSection} aria-labelledby="bank-section-title">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionKicker}>{en ? 'CARD ISSUERS' : 'بطاقات المشتريات'}</span>
          <h2 id="bank-section-title">{en ? 'Which bank issued your card?' : 'بطاقتك صادرة من أي بنك؟'}</h2>
          <p>{en ? 'These bank names appear in the supplied visual. Their appearance is not confirmation of a current partnership or an available installment program.' : 'الأسماء التالية ظاهرة في المقطع المرفق. ظهورها هنا لا يؤكد وجود شراكة حالية أو توافر برنامج تقسيط لدى أي بنك.'}</p>
        </div>
        <div className={styles.bankRail}>
          {bankOptions.map((bank) => (
            <div key={bank.id} className={styles.bankTile}>
              <span className={[styles.bankBadge, styles[bank.tone]].join(' ')}>{bank.short}</span>
              <b>{bank.label}</b>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.howSection}>
        <div className={styles.sectionHeading}>
          <span className={styles.sectionKicker}>{en ? 'A SIMPLE PROCESS' : 'خطوات واضحة'}</span>
          <h2>{en ? 'From enquiry to confirmed terms.' : 'من الاستفسار إلى تأكيد الشروط.'}</h2>
        </div>
        <div className={styles.steps}>
          <article className={styles.step}>
            <span>01</span>
            <h3>{en ? 'Choose your device' : 'حدد الجهاز'}</h3>
            <p>{en ? 'Select a product or leave it open if you are still comparing.' : 'اختر الجهاز الذي تفكر في شرائه، أو اترك الاختيار مفتوحاً.'}</p>
          </article>
          <article className={styles.step}>
            <span>02</span>
            <h3>{en ? 'Tell us about your card' : 'أخبرنا عن بطاقتك'}</h3>
            <p>{en ? 'Share the issuing bank and the repayment period you want to ask about.' : 'اختر البنك مصدر البطاقة والمدة التي تود الاستفسار عنها.'}</p>
          </article>
          <article className={styles.step}>
            <span>03</span>
            <h3>{en ? 'We confirm the details' : 'نؤكد التفاصيل معك'}</h3>
            <p>{en ? 'We check the currently available route, fees and eligibility before you decide.' : 'نراجع المسار المتاح والرسوم والأهلية قبل اتخاذك أي قرار.'}</p>
          </article>
        </div>
      </section>

      <section id="installment-enquiry" className={styles.formSection}>
        <div className={styles.formIntro}>
          <span className={styles.sectionKicker}>{en ? 'START WITH AN ENQUIRY' : 'ابدأ باستفسار'}</span>
          <h2>{en ? 'Let us check your options.' : 'دعنا نراجع خياراتك.'}</h2>
          <p>{en ? 'This form only sends a callback enquiry to Boox Store. It does not submit a bank credit application.' : 'هذا النموذج يسجل طلب تواصل مع بوكس ستور فقط، ولا يرسل طلب تمويل إلى البنك.'}</p>
          <div className={styles.privacyNote}>
            <LockKeyhole size={18} />
            <div>
              <b>{en ? 'Keep your card safe' : 'حافظ على سرية بيانات بطاقتك'}</b>
              <span>{en ? 'Never send your full card number, CVV, PIN, OTP or a photo of your card.' : 'لا ترسل رقم البطاقة الكامل أو CVV أو الرقم السري أو OTP أو صورة البطاقة.'}</span>
            </div>
          </div>
          <div className={styles.approvalNote}>
            <BadgeCheck size={18} />
            <span>{en ? 'Any installment, rate, fee or eligibility must be confirmed by the issuing bank and Boox Store before purchase.' : 'أي تقسيط أو معدل أو رسوم أو أهلية يجب تأكيدها من البنك المصدر للبطاقة وبوكس ستور قبل الشراء.'}</span>
          </div>
        </div>

        <form className={styles.form} onSubmit={submit}>
          <div className={styles.formTitle}>
            <span className={styles.formIcon}><CreditCard size={20} /></span>
            <div>
              <h3>{en ? 'Installment enquiry' : 'استفسار تقسيط'}</h3>
              <p>{en ? 'Fields marked with * are required.' : 'الحقول التي بجوارها * مطلوبة.'}</p>
            </div>
          </div>

          <label className={styles.field}>
            <span>{en ? 'Full name *' : 'الاسم بالكامل *'}</span>
            <input value={customerName} onChange={(event) => setCustomerName(event.target.value)} required minLength={2} maxLength={100} autoComplete="name" placeholder={en ? 'Your name' : 'اكتب اسمك'} />
          </label>

          <label className={styles.field}>
            <span>{en ? 'Egyptian mobile number *' : 'رقم الموبايل المصري *'}</span>
            <input value={phone} onChange={(event) => setPhone(event.target.value)} required type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="01XXXXXXXXX" />
          </label>

          <label className={styles.field}>
            <span>{en ? 'Device (optional)' : 'الجهاز المطلوب (اختياري)'}</span>
            <select value={productId} onChange={(event) => setProductId(event.target.value)}>
              <option value="">{loadingProducts ? (en ? 'Loading products…' : 'جارٍ تحميل المنتجات…') : (en ? 'I have not chosen yet' : 'لم أحدد الجهاز بعد')}</option>
              {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
            </select>
          </label>

          <div className={styles.formGrid}>
            <label className={styles.field}>
              <span>{en ? 'Card issuing bank (optional)' : 'البنك مصدر البطاقة (اختياري)'}</span>
              <select value={issuer} onChange={(event) => setIssuer(event.target.value)}>
                <option value="">{en ? 'Choose your bank' : 'اختر البنك'}</option>
                {bankOptions.map((bank) => <option key={bank.id} value={bank.id}>{bank.label}</option>)}
                <option value="other">{en ? 'Other bank' : 'بنك آخر'}</option>
              </select>
            </label>

            <label className={styles.field}>
              <span>{en ? 'Preferred period (optional)' : 'المدة التي تفضل الاستفسار عنها'}</span>
              <select value={tenor} onChange={(event) => setTenor(event.target.value)}>
                <option value="">{en ? 'No preference' : 'بدون تفضيل'}</option>
                {TENORS.map((months) => <option key={months} value={months}>{en ? months + ' months' : months + ' شهر'}</option>)}
              </select>
            </label>
          </div>

          <label className={styles.field}>
            <span>{en ? 'Additional notes (optional)' : 'ملاحظات إضافية (اختياري)'}</span>
            <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} rows={3} placeholder={en ? 'Tell us what you would like to know…' : 'اكتب أي تفاصيل تساعدنا في الرد عليك…'} />
          </label>

          <label className={styles.consent}>
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>{en ? 'I agree that Boox Store may contact me about this enquiry and use these details to respond.' : 'أوافق على أن يتواصل معي بوكس ستور بخصوص هذا الاستفسار ويستخدم بياناتي للرد عليه.'}</span>
          </label>

          {feedback && (
            <div className={feedback.tone === 'success' ? styles.successMessage : styles.errorMessage} role="status" aria-live="polite">
              <b>{feedback.text}</b>
              {feedback.reference && <span>{en ? 'Reference:' : 'رقم الاستفسار:'} <strong dir="ltr">{feedback.reference}</strong></span>}
              {feedback.tone === 'success' && <small>{en ? 'This is an enquiry reference, not a bank application or approval number.' : 'هذا رقم استفسار لدى المتجر، وليس رقم طلب تمويل أو موافقة بنكية.'}</small>}
            </div>
          )}

          <button className={styles.submitButton} type="submit" disabled={submitting || !consent}>
            {submitting ? (en ? 'Sending enquiry…' : 'جارٍ إرسال الاستفسار…') : (en ? 'Send enquiry' : 'إرسال الاستفسار')}
            {en ? <ArrowLeft size={17} /> : <ArrowUpLeft size={17} />}
          </button>
          <p className={styles.formFootnote}>{en ? 'No fees are charged by submitting this enquiry.' : 'إرسال الاستفسار لا يترتب عليه أي رسوم أو التزام بالشراء.'}</p>
        </form>
      </section>

      <section className={styles.faq}>
        <h2>{en ? 'Important before you apply' : 'معلومات مهمة قبل طلب التقسيط'}</h2>
        <div>
          <details>
            <summary>{en ? 'Does sending this form mean I am approved?' : 'هل إرسال النموذج يعني الموافقة على التقسيط؟'}</summary>
            <p>{en ? 'No. It is only a request for contact. Approval, available periods, fees and eligibility are determined after checking the actual bank program.' : 'لا. هذا مجرد طلب تواصل. الموافقة والمدة والرسوم والأهلية تتحدد بعد التحقق من برنامج البنك الفعلي.'}</p>
          </details>
          <details>
            <summary>{en ? 'Do you need my card number or OTP?' : 'هل تحتاجون رقم البطاقة أو رمز OTP؟'}</summary>
            <p>{en ? 'No. Do not share card numbers, CVV, PIN, passwords, OTPs or card photos with anyone through this form or chat.' : 'لا. لا تشارك رقم البطاقة أو CVV أو الرقم السري أو كلمات المرور أو OTP أو صور البطاقة عبر هذا النموذج أو المحادثات.'}</p>
          </details>
          <details>
            <summary>{en ? 'Are all the displayed banks supported?' : 'هل كل البنوك الظاهرة متاحة للتقسيط؟'}</summary>
            <p>{en ? 'The animation is illustrative. Boox Store will confirm the currently available issuer and program, if any, before you make a decision.' : 'الرسوم المتحركة توضيحية. سيؤكد بوكس ستور البنك والبرنامج المتاحين فعلياً، إن وُجدا، قبل اتخاذك القرار.'}</p>
          </details>
        </div>
      </section>

      <div className={styles.backLink}>
        <Link href="/products">{en ? 'Browse products' : 'تصفح المنتجات'} <ArrowLeft size={15} /></Link>
        <Link href="/support">{en ? 'Ask support' : 'اسأل الدعم'} <ArrowLeft size={15} /></Link>
      </div>
    </main>
  )
}
