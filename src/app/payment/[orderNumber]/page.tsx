'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import Link from 'next/link'

type Tracking = {
  order_number: string
  status: string
  payment_status: 'not_submitted' | 'waiting_confirmation' | 'verified' | 'rejected'
  payment_rejection_reason: string | null
  whatsapp_follow_up_url: string | null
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
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (tracking?.payment_status !== 'waiting_confirmation') return
    const interval = window.setInterval(() => {
      void refreshTracking().catch(() => undefined)
    }, 15_000)
    return () => window.clearInterval(interval)
  }, [tracking?.payment_status, orderNumber])

  async function refreshTracking(number = orderNumber) {
    if (!phone.trim()) throw new Error(en ? 'Enter the phone number used for this order' : 'أدخل رقم الهاتف المستخدم في الطلب')
    const response = await fetch(`/api/orders/track/${encodeURIComponent(number)}?phone=${encodeURIComponent(phone)}`, { cache: 'no-store' })
    const data = await response.json() as Tracking & { error?: string }
    if (!response.ok) throw new Error(data.error || 'تعذّر جلب حالة الطلب')
    setTracking(data)
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!receipt) { setMessage(en ? 'Choose a receipt image first' : 'اختر صورة الإيصال أولاً'); return }
    setBusy(true); setMessage('')
    try {
      if (!phone.trim()) throw new Error(en ? 'Enter the phone number used for this order' : 'أدخل رقم الهاتف المستخدم في الطلب')
      const form = new FormData(); form.append('receipt', receipt); form.append('order_number', orderNumber); form.append('customer_phone', phone)
      const uploaded = await fetch('/api/orders/receipt', { method: 'POST', body: form })
      const uploadData = await uploaded.json() as { receipt_url?: string; error?: string }
      if (!uploaded.ok || !uploadData.receipt_url) throw new Error(uploadData.error || (en ? 'Could not upload the receipt image' : 'تعذّر رفع صورة الإيصال'))
      const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/payment`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transaction_reference: reference, receipt_url: uploadData.receipt_url, customer_phone: phone }),
      })
      const data = await response.json() as { error?: string }
      if (!response.ok) throw new Error(data.error || 'تعذّر إرسال إثبات الدفع')
      await refreshTracking()
      setMessage(en ? 'Transfer proof submitted for review. Payment is not confirmed yet.' : 'تم إرسال إثبات التحويل للمراجعة. لم يُؤكد الدفع بعد.')
    } catch (error) { setMessage(error instanceof Error ? error.message : (en ? 'Could not complete the request' : 'تعذّر إتمام الطلب')) }
    finally { setBusy(false) }
  }

  return <main className="boox-shell min-h-[70vh] py-14" dir={en ? 'ltr' : 'rtl'}>
    <section className="mx-auto max-w-xl rounded-[20px] border border-white/10 bg-[var(--bg-card)] p-6 sm:p-8">
      <h1 className="text-2xl font-bold">{en ? 'Transfer receipt' : 'إثبات التحويل'}</h1>
      <p className="mt-3 text-[var(--text-muted)]">{en ? 'Enter the transaction reference and upload the receipt. The order will wait for store review.' : 'أدخل رقم العملية وارفع صورة الإيصال. سيظل الطلب بانتظار مراجعة المتجر.'}</p>
      <label className="mt-5 grid gap-2">{en ? 'Phone number used for the order' : 'رقم الهاتف المستخدم في الطلب'}<input required type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} className="rounded-[14px] border border-white/15 bg-transparent p-3" /></label>
      <button type="button" className="mt-3 underline" onClick={() => refreshTracking().catch(error => setMessage(error instanceof Error ? error.message : ''))}>{en ? 'Check order status' : 'عرض حالة الطلب'}</button>
      <p className="mt-5 rounded-[14px] border border-white/10 p-4">Vodafone Cash {en ? 'or' : 'أو'} InstaPay<br /><strong dir="ltr">01113614021</strong></p>
      {tracking && tracking.payment_status !== 'waiting_confirmation' && tracking.payment_status !== 'verified' && <form onSubmit={submit} className="mt-5 grid gap-4">
        <label className="grid gap-2">{en ? 'Transaction reference' : 'رقم العملية'}<input required maxLength={160} value={reference} onChange={e => setReference(e.target.value)} className="rounded-[14px] border border-white/15 bg-transparent p-3" /></label>
        <label className="grid gap-2">{en ? 'Receipt image (up to 4 MB)' : 'صورة الإيصال (حتى 4 ميجابايت)'}<input required type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setReceipt(e.target.files?.[0] ?? null)} className="rounded-[14px] border border-white/15 p-3" /></label>
        <button disabled={busy} className="boox-primary-action disabled:opacity-60">{busy ? (en ? 'Submitting' : 'جارٍ الإرسال') : (en ? 'Submit payment proof' : 'إرسال إثبات الدفع')}</button>
      </form>}
      {message && <p role="status" className="mt-4">{message}</p>}
      {tracking && <div className="mt-6 rounded-[14px] border border-white/10 p-4" aria-live="polite">
        <h2 className="font-bold">{en ? `Order status ${tracking.order_number}` : `حالة الطلب ${tracking.order_number}`}</h2><p className="mt-2">{labels[tracking.payment_status][language]}</p>
        {tracking.payment_rejection_reason && <p className="mt-2">{en ? 'Reason:' : 'السبب:'} {tracking.payment_rejection_reason}</p>}
        {tracking.whatsapp_follow_up_url && <a className="mt-3 inline-block text-[#25D366]" href={tracking.whatsapp_follow_up_url} target="_blank" rel="noreferrer">{en ? 'Follow up on WhatsApp' : 'متابعة عبر واتساب'}</a>}
      </div>}
      <div className="mt-6 flex flex-wrap gap-4"><button type="button" className="underline" onClick={() => refreshTracking().catch(error => setMessage(error instanceof Error ? error.message : ''))}>{en ? 'Refresh order status' : 'تحديث حالة الطلب'}</button><Link href="/products" className="underline">{en ? 'Back to store' : 'العودة للمتجر'}</Link></div>
    </section>
  </main>
}
