'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import {
  ArrowLeft, ArrowRight, BadgeCheck, Check, ChevronLeft, Copy, CreditCard,
  LockKeyhole, MessageCircle, Moon, ShieldCheck, Smartphone, Sun, UploadCloud,
  Wallet, Zap,
} from 'lucide-react'

type Method = 'vodafone' | 'instapay'
type Language = 'ar' | 'en'

const INITIAL_VODAFONE = '01113614021'
const INITIAL_INSTAPAY = '01113614021'
const DEMO_TOTAL = 84999

const copyText = async (value: string) => {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return false
  }
}

export default function CheckoutPaymentPreview() {
  const [method, setMethod] = useState<Method>('instapay')
  const [language, setLanguage] = useState<Language>('ar')
  const [light, setLight] = useState(false)
  const [adminView, setAdminView] = useState(false)
  const [vodafoneNumber, setVodafoneNumber] = useState(INITIAL_VODAFONE)
  const [instapayNumber, setInstapayNumber] = useState(INITIAL_INSTAPAY)
  const [vodafoneEnabled, setVodafoneEnabled] = useState(true)
  const [instapayEnabled, setInstapayEnabled] = useState(true)
  const [reference, setReference] = useState('')
  const [phone, setPhone] = useState('')
  const [receiptName, setReceiptName] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)

  const en = language === 'en'
  const number = method === 'vodafone' ? vodafoneNumber : instapayNumber
  const activeMethods = useMemo(() => [
    ...(vodafoneEnabled ? ['vodafone' as const] : []),
    ...(instapayEnabled ? ['instapay' as const] : []),
  ], [vodafoneEnabled, instapayEnabled])

  const t = (ar: string, english: string) => en ? english : ar
  const money = new Intl.NumberFormat(en ? 'en-EG' : 'ar-EG').format(DEMO_TOTAL)

  async function handleCopy() {
    const ok = await copyText(number)
    setCopied(ok)
    window.setTimeout(() => setCopied(false), 1800)
  }

  function submitDemo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reference.trim() || !phone.trim() || !receiptName) return
    setSubmitted(true)
  }

  const shell = light
    ? 'min-h-screen bg-[#F3F4F7] text-[#17171B]'
    : 'min-h-screen bg-[#07080D] text-[#F5F5F7]'
  const panel = light
    ? 'border-[#DCE0E8] bg-white shadow-[0_18px_60px_rgba(30,38,60,.07)]'
    : 'border-white/[0.09] bg-[#11131B] shadow-[0_18px_60px_rgba(0,0,0,.22)]'
  const muted = light ? 'text-[#777D8A]' : 'text-[#A0A4B1]'
  const input = light
    ? 'border-[#D9DDE6] bg-[#F7F8FA] text-[#17171B] placeholder:text-[#A1A6B1]'
    : 'border-white/10 bg-white/[0.045] text-white placeholder:text-white/35'
  const accent = '#E11D48'

  return (
    <main dir={en ? 'ltr' : 'rtl'} className={shell + ' transition-colors duration-300'}>
      <div className="mx-auto max-w-[1240px] px-4 pb-24 pt-5 sm:px-7 lg:pb-12 lg:pt-8">
        <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
          <a href="/" className="flex items-center gap-3" aria-label="Boox Store">
            <Image src="/assets/boox-store-logo-neon.png" alt="Boox Store" width={46} height={46} className="h-11 w-11 object-contain" />
            <span className="leading-tight">
              <strong className="block text-[19px] font-black tracking-tight">Boox Store</strong>
              <span className={'text-[10px] tracking-[.16em] ' + muted}>PREMIUM APPLE PRODUCTS</span>
            </span>
          </a>
          <div className="flex items-center gap-2">
            <span className={'hidden items-center gap-2 rounded-full border px-3 py-2 text-xs sm:flex ' + (light ? 'border-[#DCE0E8]' : 'border-white/10')}>
              <LockKeyhole size={13} /> {t('اتصال آمن • معاينة تصميم', 'Secure checkout • Design preview')}
            </span>
            <button onClick={() => setLanguage(en ? 'ar' : 'en')} className={'rounded-full border px-3 py-2 text-xs font-bold ' + (light ? 'border-[#DCE0E8]' : 'border-white/10')}>{en ? 'عربي' : 'EN'}</button>
            <button onClick={() => setLight(!light)} className={'grid h-9 w-9 place-items-center rounded-full border ' + (light ? 'border-[#DCE0E8]' : 'border-white/10')} aria-label="Toggle theme">
              {light ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </header>

        <div className={'mb-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ' + (light ? 'border-violet-200 bg-violet-50 text-violet-900' : 'border-violet-400/20 bg-violet-400/[0.07] text-violet-200')}>
          <div className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
            <Zap size={15} />
            {t('نسخة معاينة تفاعلية — لا تنفّذ تحويلًا حقيقيًا ولا تنشئ طلبًا.', 'Interactive preview — no real transfer or order is created.')}
          </div>
          <div className="flex rounded-full border border-current/15 p-1 text-xs">
            <button onClick={() => setAdminView(false)} className={'rounded-full px-3 py-1.5 ' + (!adminView ? 'bg-current/10 font-bold' : 'opacity-65')}>{t('واجهة العميل', 'Customer view')}</button>
            <button onClick={() => setAdminView(true)} className={'rounded-full px-3 py-1.5 ' + (adminView ? 'bg-current/10 font-bold' : 'opacity-65')}>{t('إعدادات الأدمن', 'Admin settings')}</button>
          </div>
        </div>

        {adminView ? (
          <section className="mx-auto max-w-4xl">
            <div className="mb-7">
              <p className="mb-2 text-xs font-bold tracking-[.18em] text-violet-400">BOOX STORE / CONTROL CENTER</p>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t('إعدادات وسائل الدفع', 'Payment methods')}</h1>
              <p className={'mt-3 max-w-2xl text-sm leading-7 ' + muted}>{t('تحكم في وسائل التحويل وأرقام الاستقبال التي تظهر للعملاء في صفحة إتمام الشراء. التغييرات هنا تجريبية ولا تُحفظ في قاعدة البيانات.', 'Manage the transfer methods and receiving details shown to customers. Changes here are local preview state only and are not saved to the database.')}</p>
            </div>
            <div className={'grid gap-5 rounded-[28px] border p-5 sm:p-8 ' + panel}>
              <div className="flex items-center justify-between gap-3 border-b border-current/10 pb-5">
                <div>
                  <h2 className="text-lg font-extrabold">{t('قنوات التحويل', 'Transfer channels')}</h2>
                  <p className={'mt-1 text-xs ' + muted}>{t('فعّل أو أوقف كل وسيلة بشكل مستقل.', 'Enable or disable each method independently.')}</p>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-500">{t('إعدادات المتجر', 'Store settings')}</span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className={'rounded-2xl border p-5 ' + (light ? 'border-[#E4D6D8] bg-[#FFF9FA]' : 'border-[#E11D48]/25 bg-[#E11D48]/[0.055]')}>
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#E60000] text-white"><Smartphone size={23} /></div>
                      <div><strong className="block">Vodafone Cash</strong><span className={'text-xs ' + muted}>{t('محفظة فودافون كاش', 'Mobile wallet')}</span></div>
                    </div>
                    <label className="flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={vodafoneEnabled} onChange={e => setVodafoneEnabled(e.target.checked)} className="h-4 w-4 accent-rose-600" />
                      {t('مفعّل', 'Enabled')}
                    </label>
                  </div>
                  <label className="mb-2 block text-xs font-bold">{t('رقم المحفظة', 'Wallet number')}</label>
                  <input dir="ltr" value={vodafoneNumber} onChange={e => setVodafoneNumber(e.target.value)} className={'w-full rounded-xl border px-4 py-3 text-left text-lg font-bold tracking-wider outline-none focus:border-rose-500 ' + input} placeholder="01XXXXXXXXX" />
                  <p className={'mt-2 text-[11px] ' + muted}>{t('اكتب رقم المحفظة الذي يستقبل تحويلات العملاء.', 'Enter the wallet number that receives customer transfers.')}</p>
                </div>

                <div className={'rounded-2xl border p-5 ' + (light ? 'border-[#DAD7EF] bg-[#FAF9FF]' : 'border-violet-400/25 bg-violet-400/[0.055]')}>
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-[#6747D8] to-[#2D77D7] text-white"><Zap size={23} /></div>
                      <div><strong className="block">InstaPay</strong><span className={'text-xs ' + muted}>{t('إنستاباي', 'Instant payment')}</span></div>
                    </div>
                    <label className="flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={instapayEnabled} onChange={e => setInstapayEnabled(e.target.checked)} className="h-4 w-4 accent-violet-600" />
                      {t('مفعّل', 'Enabled')}
                    </label>
                  </div>
                  <label className="mb-2 block text-xs font-bold">{t('رقم الهاتف أو عنوان الدفع IPA', 'Phone number or IPA address')}</label>
                  <input dir="ltr" value={instapayNumber} onChange={e => setInstapayNumber(e.target.value)} className={'w-full rounded-xl border px-4 py-3 text-left text-lg font-bold tracking-wider outline-none focus:border-violet-500 ' + input} placeholder="name@instapay" />
                  <p className={'mt-2 text-[11px] ' + muted}>{t('يمكنك وضع رقم الهاتف المرتبط بإنستاباي أو عنوان IPA الصحيح.', 'Use the linked phone number or the correct InstaPay IPA address.')}</p>
                </div>
              </div>

              <div className={'rounded-2xl border p-4 ' + (light ? 'border-[#DCE0E8] bg-[#F7F8FA]' : 'border-white/10 bg-white/[0.025]')}>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 shrink-0 text-emerald-500" size={19} />
                  <div>
                    <strong className="text-sm">{t('حماية إعدادات الدفع', 'Payment configuration safety')}</strong>
                    <p className={'mt-1 text-xs leading-6 ' + muted}>{t('يجب أن تكون أرقام الاستقبال صحيحة ومملوكة للمتجر. لا تظهر بيانات التحويل إلا لطلب قائم، ولا يتم اعتماد الدفع آليًا بمجرد رفع صورة.', 'Receiving details must belong to the store. Transfer details should be shown in the context of a real order, and uploading a receipt never auto-confirms payment.')}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className={'text-xs ' + muted}>{t('المعاينة المباشرة تستخدم القيم أعلاه.', 'The customer preview uses the values above.')}</span>
                <button onClick={() => setSaved(true)} className="rounded-full bg-[#F5F5F7] px-6 py-3 text-sm font-extrabold text-[#101116] transition hover:-translate-y-0.5">{t('حفظ إعدادات المعاينة', 'Save preview settings')}</button>
              </div>
              {saved && <p role="status" className="text-sm font-semibold text-emerald-500">{t('تم تحديث المعاينة محليًا فقط. لم يتم الحفظ في الموقع.', 'Preview state updated locally only. Nothing was saved to the live site.')}</p>}
            </div>
          </section>
        ) : (
          <>
            <div className="mb-8">
              <p className="mb-2 text-xs font-bold tracking-[.18em] text-violet-400">BOOX STORE / CHECKOUT</p>
              <h1 className="text-3xl font-black tracking-tight sm:text-[42px]">{t('خطوة واحدة تفصلك عن جهازك الجديد.', 'One step closer to your new device.')}</h1>
              <p className={'mt-3 text-sm ' + muted}>{t('راجع طلبك، اختر وسيلة التحويل، وأكمل بيانات الدفع بأمان.', 'Review your order, choose a transfer method, and submit your payment details securely.')}</p>
            </div>

            <div className="mb-8 grid grid-cols-3 gap-2 sm:max-w-[620px]">
              {[
                [t('السلة', 'Cart'), true],
                [t('الدفع', 'Payment'), true],
                [t('التأكيد', 'Confirmation'), false],
              ].map(([label, done], index) => (
                <div key={String(label)} className="flex items-center gap-2">
                  <span className={'grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-black ' + (done ? 'bg-[#F5F5F7] text-[#101116]' : (light ? 'bg-[#E2E5EC] text-[#6B7280]' : 'bg-white/10 text-white/55'))}>{done ? <Check size={15} /> : index + 1}</span>
                  <span className={'text-xs font-bold sm:text-sm ' + (done ? '' : muted)}>{label}</span>
                  {index < 2 && <span className={'mx-1 h-px flex-1 ' + (light ? 'bg-[#D9DDE6]' : 'bg-white/10')} />}
                </div>
              ))}
            </div>

            {submitted ? (
              <section className={'mx-auto max-w-2xl rounded-[30px] border p-7 text-center sm:p-12 ' + panel}>
                <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-full bg-amber-500/10 text-amber-500"><ShieldCheck size={38} /></div>
                <p className="mb-2 text-xs font-bold tracking-[.16em] text-amber-500">{t('حالة الطلب', 'ORDER STATUS')}</p>
                <h2 className="text-2xl font-black sm:text-3xl">{t('بانتظار تأكيد الدفع من المتجر', 'Awaiting store confirmation')}</h2>
                <p className={'mx-auto mt-4 max-w-lg text-sm leading-7 ' + muted}>{t('تم إرسال بيانات التحويل في هذه المعاينة. في الموقع الفعلي سيظهر رقم طلبك، وستراجع الإدارة الإثبات قبل اعتماد الدفع.', 'In the live store, your order number and receipt will be saved. The store team must review the transfer before payment is confirmed.')}</p>
                <div className={'mt-7 rounded-2xl border p-4 text-sm ' + (light ? 'border-[#DCE0E8] bg-[#F7F8FA]' : 'border-white/10 bg-white/[0.03]')}>
                  <div className="flex justify-between"><span className={muted}>{t('وسيلة الدفع', 'Method')}</span><strong>{method === 'vodafone' ? 'Vodafone Cash' : 'InstaPay'}</strong></div>
                  <div className="mt-3 flex justify-between"><span className={muted}>{t('المبلغ', 'Amount')}</span><strong>{money} EGP</strong></div>
                </div>
                <button onClick={() => setSubmitted(false)} className="mt-7 rounded-full border border-current/15 px-6 py-3 text-sm font-bold">{t('العودة للمعاينة', 'Back to preview')}</button>
              </section>
            ) : (
              <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                <div className="space-y-6">
                  <section className={'rounded-[26px] border p-5 sm:p-7 ' + panel}>
                    <div className="mb-6 flex items-center justify-between gap-3">
                      <div><h2 className="text-xl font-extrabold">{t('اختر طريقة الدفع', 'Choose payment method')}</h2><p className={'mt-1 text-xs ' + muted}>{t('تحويل مباشر من تطبيقك المفضل', 'Direct transfer from your preferred app')}</p></div>
                      <Wallet size={22} className={muted} />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {activeMethods.map(item => {
                        const selected = method === item
                        const isVodafone = item === 'vodafone'
                        return (
                          <button key={item} onClick={() => setMethod(item)} className={'group relative flex items-center gap-3 rounded-2xl border p-4 text-right transition-all duration-200 ' + (selected ? (isVodafone ? 'border-[#E60000] bg-[#E60000]/[0.07] ring-1 ring-[#E60000]/30' : 'border-violet-500 bg-violet-500/[0.08] ring-1 ring-violet-500/30') : (light ? 'border-[#DCE0E8] bg-[#F9FAFC] hover:border-[#B8BFCD]' : 'border-white/10 bg-white/[0.025] hover:bg-white/[0.05]'))}>
                            <span className={'grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white ' + (isVodafone ? 'bg-[#E60000]' : 'bg-gradient-to-br from-[#6747D8] to-[#2D77D7]')}>{isVodafone ? <Smartphone size={23} /> : <Zap size={23} />}</span>
                            <span className="min-w-0 flex-1"><strong className="block text-sm">{isVodafone ? 'Vodafone Cash' : 'InstaPay'}</strong><span className={'mt-1 block text-[11px] ' + muted}>{isVodafone ? t('محفظة فودافون كاش', 'Vodafone wallet') : t('تحويل لحظي عبر إنستاباي', 'Instant bank transfer')}</span></span>
                            <span className={'grid h-5 w-5 place-items-center rounded-full border ' + (selected ? (isVodafone ? 'border-[#E60000] bg-[#E60000] text-white' : 'border-violet-500 bg-violet-500 text-white') : 'border-current/25')}>{selected && <Check size={12} />}</span>
                          </button>
                        )
                      })}
                      {activeMethods.length === 0 && <p className={'col-span-2 rounded-xl border border-amber-500/30 p-4 text-sm text-amber-500'}>{t('لا توجد وسيلة دفع مفعّلة حاليًا. تواصل مع المتجر.', 'No payment methods are currently enabled. Contact the store.')}</p>}
                    </div>
                  </section>

                  <section className={'rounded-[26px] border p-5 sm:p-7 ' + panel}>
                    <div className="mb-5 flex items-center gap-3">
                      <div className={'grid h-10 w-10 place-items-center rounded-xl ' + (method === 'vodafone' ? 'bg-[#E60000] text-white' : 'bg-gradient-to-br from-[#6747D8] to-[#2D77D7] text-white')}>{method === 'vodafone' ? <Smartphone size={20} /> : <Zap size={20} />}</div>
                      <div><h2 className="font-extrabold">{t('بيانات التحويل', 'Transfer details')}</h2><p className={'text-xs ' + muted}>{t('حوّل المبلغ الموضح أدناه إلى الحساب التالي', 'Transfer the exact amount to the account below')}</p></div>
                    </div>
                    <div className={'rounded-2xl border p-4 sm:p-5 ' + (light ? 'border-[#E0E3EA] bg-[#F7F8FB]' : 'border-white/10 bg-[#090A10]')}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={'text-xs ' + muted}>{method === 'vodafone' ? t('رقم محفظة فودافون كاش', 'Vodafone Cash wallet') : t('رقم إنستاباي / عنوان IPA', 'InstaPay number / IPA')}</span>
                        <span className={'rounded-full px-2.5 py-1 text-[10px] font-bold ' + (method === 'vodafone' ? 'bg-red-500/10 text-red-500' : 'bg-violet-500/10 text-violet-500')}>{t('بيانات استقبال المتجر', 'Store receiving details')}</span>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <strong dir="ltr" className="text-[clamp(21px,4vw,30px)] font-black tracking-[.06em]">{number || t('غير متاح', 'Not configured')}</strong>
                        <button type="button" onClick={handleCopy} disabled={!number} className={'flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold text-white disabled:opacity-40 ' + (method === 'vodafone' ? 'bg-[#E60000]' : 'bg-[#5A4BD8]')}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? t('تم النسخ', 'Copied') : t('نسخ الرقم', 'Copy')}</button>
                      </div>
                    </div>
                    <div className={'mt-4 grid gap-3 text-xs leading-6 ' + muted}>
                      <p className="flex gap-2"><span className="font-black text-current">01</span>{t('افتح تطبيق فودافون كاش أو إنستاباي واختر التحويل.', 'Open Vodafone Cash or InstaPay and choose transfer.')}</p>
                      <p className="flex gap-2"><span className="font-black text-current">02</span>{t('حوّل نفس إجمالي الطلب بالضبط، دون تقريب.', 'Transfer the exact order total. Do not round the amount.')}</p>
                      <p className="flex gap-2"><span className="font-black text-current">03</span>{t('احتفظ برقم العملية وصورة الإيصال لإرسالهما بالأسفل.', 'Keep the transaction reference and receipt for submission below.')}</p>
                    </div>
                  </section>

                  <form onSubmit={submitDemo} className={'rounded-[26px] border p-5 sm:p-7 ' + panel}>
                    <div className="mb-5"><h2 className="text-xl font-extrabold">{t('إرسال إثبات التحويل', 'Submit transfer proof')}</h2><p className={'mt-1 text-xs ' + muted}>{t('لن يتم اعتماد الدفع قبل مراجعة فريق المتجر.', 'Payment is not confirmed until the store reviews it.')}</p></div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="grid gap-2 text-xs font-bold">{t('رقم الهاتف المسجل بالطلب', 'Order phone number')}<input required dir="ltr" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" className={'w-full rounded-xl border px-4 py-3 text-left text-sm outline-none focus:border-violet-500 ' + input} /></label>
                      <label className="grid gap-2 text-xs font-bold">{t('رقم العملية / المرجع', 'Transaction reference')}<input required value={reference} onChange={e => setReference(e.target.value)} placeholder={t('أدخل رقم العملية', 'Enter transaction reference')} className={'w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-violet-500 ' + input} /></label>
                    </div>
                    <label className={'mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-7 text-center transition hover:border-violet-400 ' + (light ? 'border-[#C9CED9] bg-[#F8F9FB]' : 'border-white/15 bg-white/[0.025]')}>
                      <UploadCloud size={25} className={muted} />
                      <strong className="mt-3 text-sm">{receiptName || t('ارفع صورة إيصال التحويل', 'Upload transfer receipt')}</strong>
                      <span className={'mt-1 text-[11px] ' + muted}>{t('JPG أو PNG أو WebP • حتى 4 ميجابايت', 'JPG, PNG or WebP • up to 4 MB')}</span>
                      <input required type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => setReceiptName(e.target.files?.[0]?.name || '')} />
                    </label>
                    <button type="submit" disabled={activeMethods.length === 0 || !number} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#F5F5F7] px-6 py-4 text-sm font-black text-[#111116] transition hover:-translate-y-0.5 disabled:opacity-40">{t('إرسال إثبات الدفع', 'Submit payment proof')}<ArrowLeft size={17} /></button>
                    <p className={'mt-4 flex items-center justify-center gap-2 text-center text-[11px] ' + muted}><LockKeyhole size={13} />{t('بياناتك وإثبات التحويل مخصصة لمراجعة طلبك فقط.', 'Your details and receipt are used only to review your order.')}</p>
                  </form>
                </div>

                <aside className="space-y-5 lg:sticky lg:top-6">
                  <section className={'rounded-[26px] border p-5 sm:p-6 ' + panel}>
                    <div className="mb-5 flex items-center justify-between"><h2 className="font-extrabold">{t('ملخص الطلب', 'Order summary')}</h2><span className={'text-[10px] ' + muted}>BX-2026-0148 · DEMO</span></div>
                    <div className="flex gap-4">
                      <div className={'grid h-24 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl ' + (light ? 'bg-[#EEF0F5]' : 'bg-[#1B1C25]')}>
                        <Smartphone size={42} strokeWidth={1.1} className={muted} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <strong className="block leading-6">iPhone 18 Pro Max</strong>
                        <p className={'mt-1 text-xs ' + muted}>256GB · Burgundy</p>
                        <p className={'mt-2 text-xs ' + muted}>{t('الكمية: 1', 'Quantity: 1')}</p>
                      </div>
                    </div>
                    <div className={'my-5 border-t border-dashed ' + (light ? 'border-[#D9DDE6]' : 'border-white/10')} />
                    <div className={'flex justify-between text-xs ' + muted}><span>{t('قيمة المنتجات', 'Items subtotal')}</span><span>{money} EGP</span></div>
                    <div className={'mt-3 flex justify-between text-xs ' + muted}><span>{t('التوصيل', 'Delivery')}</span><span>{t('يحدد قبل التأكيد', 'Confirmed by store')}</span></div>
                    <div className={'my-5 border-t ' + (light ? 'border-[#E2E5EB]' : 'border-white/10')} />
                    <div className="flex items-end justify-between gap-3"><span className="text-sm font-bold">{t('الإجمالي', 'Total')}</span><strong className="text-2xl font-black tracking-tight">{money}<span className="ms-1 text-xs font-bold">EGP</span></strong></div>
                    <p className={'mt-2 text-[10px] leading-5 ' + muted}>{t('هذه بيانات تجريبية للتصميم فقط، وليست سعرًا أو طلبًا فعليًا.', 'Demo data for design review only; not a live price or order.')}</p>
                  </section>
                  <section className={'rounded-[22px] border p-5 ' + panel}>
                    <div className="flex items-center gap-3"><BadgeCheck className="text-emerald-500" size={22} /><strong className="text-sm">{t('مراجعة يدوية موثوقة', 'Human payment review')}</strong></div>
                    <p className={'mt-2 text-xs leading-6 ' + muted}>{t('لن تتغير حالة الطلب إلى «مدفوع» إلا بعد تحقق الإدارة من التحويل الفعلي.', 'Your order is not marked paid until the store verifies the actual transfer.')}</p>
                  </section>
                  <a href="https://wa.me/201113614021" target="_blank" rel="noreferrer" className={'flex items-center justify-center gap-2 rounded-full border px-5 py-3 text-xs font-bold ' + (light ? 'border-[#DCE0E8]' : 'border-white/10')}><MessageCircle size={16} className="text-[#25D366]" />{t('تحتاج مساعدة؟ تواصل معنا', 'Need help? Contact us')}</a>
                </aside>
              </div>
            )}
          </>
        )}

        <footer className={'mt-12 flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-[10px] ' + (light ? 'border-[#DCE0E8] text-[#858B98]' : 'border-white/10 text-white/40')}>
          <span>© Boox Store · {t('تجربة شراء مصممة بعناية', 'A carefully designed shopping experience')}</span>
          <span className="flex items-center gap-2"><ShieldCheck size={13} />{t('تحويل يدوي • تأكيد من المتجر', 'Manual transfer • Store confirmation')}</span>
        </footer>
      </div>
    </main>
  )
}
