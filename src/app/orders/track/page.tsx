'use client';
import { StorePageShell } from '@/components/store-page-shell';
import { useState } from 'react';
export default function TrackPage() {
  const [result, setResult] = useState('');
  async function submit(form: FormData) {
    setResult('');
    const order = String(form.get('orderNumber')).trim();
    const phone = String(form.get('phone')).trim();
    const response = await fetch(`/api/orders/track/${encodeURIComponent(order)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone }) });
    const data: unknown = await response.json();
    if (!response.ok || !data || typeof data !== 'object' || !('paymentStatus' in data)) { setResult('لم يتم العثور على الطلب.'); return; }
    const labels: Record<string, string> = { not_submitted: 'لم يتم إرسال إثبات الدفع بعد.', waiting_confirmation: 'بانتظار تأكيد الدفع من المتجر.', verified: 'تم تأكيد الدفع من المتجر.', rejected: 'تعذر تأكيد التحويل.' };
    setResult(labels[String(data.paymentStatus)] ?? 'تعذر عرض حالة الطلب.');
  }
  return <StorePageShell><main className="page-container narrow-page"><p className="section-kicker">BOOX STORE</p><h1>متابعة طلبك</h1><form action={submit} className="store-form"><label>رقم الطلب<input name="orderNumber" required pattern="BX-[0-9]{4}" /></label><label>رقم الهاتف<input name="phone" required inputMode="tel" autoComplete="tel" /></label><button className="button button-light">متابعة</button></form>{result && <p role="status">{result}</p>}</main></StorePageShell>;
}
