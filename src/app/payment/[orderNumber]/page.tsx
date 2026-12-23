'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import Link from 'next/link'
import { Check, Copy, ShieldCheck, Smartphone, UploadCloud, Zap } from 'lucide-react'

type PaymentMethod = {
  id: 'vodafone_cash' | 'instapay'
  label: string
  account_name: string | null
  receiving_address: string
  enabled: true
}

type Tracking = {
  order_number: string
  status: string
  payment_status: 'not_submitted' | 'waiting_confirmation' | 'verified' | 'rejected'
  payment_rejection_reason: string | null
  whatsapp_follow_up_url: string | null
  product_name: string | null
  quantity: number | null
  total_price: number | string | null
}

const labels: Record<Tracking['payment_status'], { ar: string; en: string }> = {
  not_submitted: { ar: 'لم يُرسل إثبات الدفع', en: 'Payment proof not submitted' },
  waiting_confirmation: { ar: 'بانتظار تأكيد الدفع من المتجر', en: 'Awaiting store payment confirmation' },
  verified: { ar: 'تم تأكيد الدفع من المتجر', en: 'Payment confirmed by the store' },
  rejected: { ar: 'تعذّر تأكيد التحويل', en: 'Transfer could not be confirmed' },
}

export default function PaymentPage() {
  const params = useParams<{ orderNumber: string }>()
  const orderNumber = params.orderNumber.toUpperCase()
  const language = useSiteLanguage()
  const en = language === 'en'
  const [reference, setReference] = useState('')
  const [phone, setPhone] = useState('')
  const [receipt, setReceipt] = useState<File | null>(null)
  const [tracking, setTracking] = useState<Tracking | null>(null)
  const [methods, setMethods] = useState<PaymentMethod[]>([])
  const [method, setMethod] = useState<PaymentMethod['id'] | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const selectedMethod = methods.find(item => item.id === method) ?? methods[0] ?? null

  useEffect(() => {
    let active = true
    fetch('/api/payment-methods', { cache: 'no-store' })
      .then(async response => {
        const data = await response.json() as { methods?: PaymentMethod[]; error?: string }
        if (!response.ok) throw new Error(data.error || 'تعذر تحميل وسائل الدفع')
        if (!active) return
        const available = Array.isArray(data.methods) ? data.methods : []
        setMethods(available)
        setMethod(current => current && available.some(item => item.id === current) ? current : available[0]?.id ?? null)
      })
      .catch(error => { if (active) setMessage(error instanceof Error ? error.message : 'تعذر تحميل وسائل الدفع') })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (tracking?.payment_status !== 'waiting_confirmation') return
    const interval = window.setInterval(() => { void refreshTracking().catch(() => undefined) }, 15_000)
    return () => window.clearInterval(interval)
  }, [tracking?.payment_status, orderNumber])

  async function refreshTracking(number = orderNumber) {
    if (!phone.trim()) throw new Error(en ? 'Enter the phone number used for this order' : 'أدخل رقم الهاتف المستخدم في الطلب')
    const response = await fetch(`/api/orders/track/${encodeURIComponent(number)}?phone=${encodeURIComponent(phone)}`, { cache: 'no-store' })
    const data = await response.json() as Tracking & { error?: string }
    if (!response.ok) throw new Error(data.error || 'تعذّر جلب حالة الطلب')
    setTracking(data)
  }

  async function copyReceivingAddress() {
    if (!selectedMethod) return
    try {
      await navigator.clipboard.writeText(selectedMethod.receiving_address)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setMessage(en ? 'Could not copy the receiving details' : 'تعذر نسخ بيانات التحويل')
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!receipt) { setMessage(en ? 'Choose a receipt image first' : 'اختر صورة الإيصال أولاً'); return }
    if (!selectedMethod) { setMessage(en ? 'No payment method is currently available' : 'لا توجد وسيلة دفع متاحة حالياً'); return }
    setBusy(true); setMessage('')
    try {
      if (!phone.trim()) throw new Error(en ? 'Enter the phone number used for this order' : 'أدخل رقم الهاتف المستخدم في الطلب')
      const form = new FormData()
      form.append('receipt', receipt)
      form.append('order_number', orderNumber)
      form.append('customer_phone', phone)
      const uploaded = await fetch('/api/orders/receipt', { method: 'POST', body: form })
      const uploadData = await uploaded.json() as { receipt_url?: string; error?: string }
      if (!uploaded.ok || !uploadData.receipt_url) throw new Error(uploadData.error || (en ? 'Could not upload the receipt image' : 'تعذّر رفع صورة الإيصال'))
      const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_method: selectedMethod.id,
          transaction_reference: reference,
          receipt_url: uploadData.receipt_url,
          customer_phone: phone,
        }),
      })
      const data = await response.json() as { error?: string }
      if (!response.ok) throw new Error(data.error || 'تعذّر إرسال إثبات الدفع')
      await refreshTracking()
      setMessage(en ? 'Transfer proof submitted for review. Payment is not confirmed yet.' : 'تم إرسال إثبات التحويل للمراجعة. لم يُؤكد الدفع بعد.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : (en ? 'Could not complete the request' : 'تعذّر إتمام الطلب'))
    } finally { setBusy(false) }
  }

  return (
    <main className="boox-payment boox-shell min-h-[70vh] py-10 sm:py-14" dir={en ? 'ltr' : 'rtl'}>
      <section className="payment-panel mx-auto max-w-3xl overflow-hidden rounded-[28px] border border-white/10 bg-[var(--bg-card)] shadow-[0_24px_80px_rgba(0,0,0,.22)]">
        <div className="payment-heading border-b border-white/10 px-6 py-7 sm:px-9">
          <p className="payment-eyebrow text-xs font-bold tracking-[.18em] text-violet-400">BOOX STORE / SECURE CHECKOUT</p>
          <div className="mt-3 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black sm:text-3xl">{en ? 'Complete your payment' : 'إتمام الدفع والشراء'}</h1>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{en ? 'Transfer using one of the available methods, then submit your receipt.' : 'حوّل باستخدام إحدى الوسائل المتاحة، ثم أرسل إيصال التحويل للمراجعة.'}</p>
            </div>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-500"><ShieldCheck size={25} /></span>
          </div>
          <div className="mt-5 inline-flex rounded-full border border-white/10 px-3 py-2 text-xs font-semibold text-[var(--text-muted)]">
            {en ? 'Order number' : 'رقم الطلب'}: <b className="ms-2 text-[var(--text-primary)]" dir="ltr">{orderNumber}</b>
          </div>
        </div>

        <div className="payment-body grid gap-6 p-6 sm:p-9">
          {tracking && (
            <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
              <p className="text-xs font-bold tracking-wider text-[var(--text-muted)]">{en ? 'ORDER SUMMARY' : 'ملخص الطلب'}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-extrabold">{tracking.product_name || (en ? 'Store order' : 'طلب من المتجر')}</p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{en ? 'Quantity' : 'الكمية'}: {tracking.quantity ?? 1}</p>
                </div>
                <div className="text-end">
                  <p className="text-xs text-[var(--text-muted)]">{en ? 'Order total' : 'إجمالي الطلب'}</p>
                  <p className="mt-1 text-xl font-black" dir="ltr">
                    {tracking.total_price === null ? (en ? 'To be confirmed' : 'يُحدد مع المتجر') : `${Number(tracking.total_price).toLocaleString(en ? 'en-US' : 'ar-EG')} EGP`}
                  </p>
                </div>
              </div>
              {tracking.total_price === null && <p className="mt-3 text-xs leading-6 text-amber-500">{en ? 'The store must confirm the final amount before you transfer.' : 'يجب تأكيد المبلغ النهائي من المتجر قبل إجراء التحويل.'}</p>}
            </div>
          )}
          <div>
            <h2 className="mb-3 text-lg font-extrabold">{en ? '1. Select transfer method' : '١. اختر وسيلة التحويل'}</h2>
            {methods.length === 0 ? (
              <p className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-500">{en ? 'No transfer method is configured yet. Please contact the store.' : 'لم يتم إعداد وسائل التحويل بعد. يرجى التواصل مع المتجر.'}</p>
            ) : (
              <div className="payment-methods grid gap-3 sm:grid-cols-2">
                {methods.map(item => {
                  const active = selectedMethod?.id === item.id
                  const vodafone = item.id === 'vodafone_cash'
                  return (
                    <button key={item.id} type="button" onClick={() => setMethod(item.id)} aria-pressed={active}
                      className={`flex items-center gap-3 rounded-2xl border p-4 text-start transition-all ${active ? 'border-violet-400 bg-violet-500/10 ring-1 ring-violet-400/30' : 'border-white/10 bg-white/[.025] hover:border-white/20'}`}>
                      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white ${vodafone ? 'bg-[#E60000]' : 'bg-gradient-to-br from-[#6747D8] to-[#2D77D7]'}`}>
                        {vodafone ? <Smartphone size={23} /> : <Zap size={23} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block">{vodafone ? 'Vodafone Cash' : 'InstaPay'}</b>
                        <small className="mt-1 block text-[var(--text-muted)]">{vodafone ? (en ? 'Mobile wallet transfer' : 'تحويل إلى محفظة فودافون') : (en ? 'Instant bank transfer' : 'تحويل لحظي عبر إنستاباي')}</small>
                      </span>
                      <span className={`grid h-5 w-5 place-items-center rounded-full border ${active ? 'border-violet-400 bg-violet-400 text-white' : 'border-white/25'}`}>{active && <Check size={13} />}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {selectedMethod && (
            <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[var(--text-muted)]">{en ? 'TRANSFER TO' : 'حوّل إلى'}</p>
                  <h3 className="mt-1 text-lg font-black">{selectedMethod.label}</h3>
                </div>
                <span className="text-xs font-bold text-emerald-500">{en ? 'Store receiving account' : 'حساب الاستقبال الخاص بالمتجر'}</span>
              </div>
              {selectedMethod.account_name && <p className="mt-3 text-sm text-[var(--text-muted)]">{en ? 'Account holder' : 'اسم صاحب الحساب'}: <b className="text-[var(--text-primary)]">{selectedMethod.account_name}</b></p>}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/10 p-4">
                <strong dir="ltr" className="break-all text-xl font-black tracking-wide">{selectedMethod.receiving_address}</strong>
                <button type="button" onClick={copyReceivingAddress} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-bold">
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? (en ? 'Copied' : 'تم النسخ') : (en ? 'Copy' : 'نسخ الرقم')}
                </button>
              </div>
              <p className="mt-3 text-xs leading-6 text-[var(--text-muted)]">{en ? 'Verify the receiving details before sending. This is a manual transfer flow, not a direct provider checkout.' : 'تأكد من بيانات الاستقبال قبل التحويل. هذه عملية تحويل يدوي وليست بوابة دفع متصلة مباشرة بمزود الخدمة.'}</p>
            </div>
          )}

          <form onSubmit={submit} className="payment-proof grid gap-4">
            <h2 className="text-lg font-extrabold">{en ? '2. Submit transfer proof' : '٢. أرسل إثبات التحويل'}</h2>
            <label className="grid gap-2 text-sm font-semibold">
              {en ? 'Phone number used for the order' : 'رقم الهاتف المستخدم في الطلب'}
              <div className="flex flex-wrap gap-2">
                <input required type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-white/15 bg-transparent p-3" />
                <button type="button" onClick={() => refreshTracking().catch(error => setMessage(error instanceof Error ? error.message : ''))} className="rounded-xl border border-white/15 px-4 py-3 text-xs font-bold">{en ? 'Load order total' : 'عرض ملخص الطلب'}</button>
              </div>
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              {en ? 'Transaction reference' : 'رقم العملية'}
              <input required maxLength={160} value={reference} onChange={e => setReference(e.target.value)} className="rounded-xl border border-white/15 bg-transparent p-3" />
            </label>
            <label className="grid gap-2 text-sm font-semibold">
              {en ? 'Transfer receipt image (up to 4 MB)' : 'صورة إيصال التحويل (حتى ٤ ميجابايت)'}
              <span className="flex items-center gap-3 rounded-xl border border-dashed border-white/20 p-4 text-sm text-[var(--text-muted)]"><UploadCloud size={19} />{receipt?.name ?? (en ? 'Choose receipt image' : 'اختر صورة الإيصال')}</span>
              <input required type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setReceipt(e.target.files?.[0] ?? null)} className="sr-only" />
            </label>
            <button disabled={busy || !selectedMethod || tracking?.payment_status === 'waiting_confirmation' || tracking?.payment_status === 'verified'} className="boox-primary-action mt-2 disabled:opacity-50">
              {busy ? (en ? 'Submitting...' : 'جارٍ الإرسال...') : (en ? 'Submit transfer proof' : 'إرسال إثبات التحويل')}
            </button>
          </form>

          {tracking && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 px-4 py-3 text-sm">
              <span>{en ? 'Payment status' : 'حالة الدفع'}: <b>{labels[tracking.payment_status][language]}</b></span>
              <button type="button" className="underline text-[var(--text-muted)]" onClick={() => refreshTracking().catch(error => setMessage(error instanceof Error ? error.message : ''))}>{en ? 'Refresh status' : 'تحديث الحالة'}</button>
            </div>
          )}

          {tracking && (
            <div className="rounded-2xl border border-white/10 p-4" aria-live="polite">
              <h2 className="font-bold">{en ? `Order status ${tracking.order_number}` : `حالة الطلب ${tracking.order_number}`}</h2>
              <p className="mt-2 text-sm">{labels[tracking.payment_status][language]}</p>
              {tracking.payment_rejection_reason && <p className="mt-2 text-sm">{en ? 'Reason:' : 'السبب:'} {tracking.payment_rejection_reason}</p>}
              {tracking.whatsapp_follow_up_url && <a className="mt-3 inline-block text-[#25D366]" href={tracking.whatsapp_follow_up_url} target="_blank" rel="noreferrer">{en ? 'Follow up on WhatsApp' : 'متابعة عبر واتساب'}</a>}
            </div>
          )}
          {message && <p role="status" className="text-sm font-semibold text-emerald-500">{message}</p>}
          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-5 text-sm">
            <Link href="/products" className="underline">{en ? 'Back to store' : 'العودة للمتجر'}</Link>
            <span className="text-xs text-[var(--text-muted)]">{en ? 'Payment is confirmed only after store review.' : 'لا يتم تأكيد الدفع إلا بعد مراجعة المتجر.'}</span>
          </div>
        </div>
      </section>
    </main>
  )
}
