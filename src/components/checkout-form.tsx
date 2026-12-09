'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
export function CheckoutForm({ productId }: { productId: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  async function submit(form: FormData) {
    setError('');
    const response = await fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId, customerName: form.get('name'), customerPhone: form.get('phone'), quantity: Number(form.get('quantity')) }) });
    const result: unknown = await response.json();
    if (!response.ok || !result || typeof result !== 'object' || !('orderNumber' in result) || typeof result.orderNumber !== 'string') { setError('تعذر إنشاء الطلب، راجع البيانات وحاول مرة أخرى.'); return; }
    router.push(`/payment/${encodeURIComponent(result.orderNumber)}`);
  }
  return <form action={submit} className="store-form"><label>الاسم<input name="name" required minLength={2} maxLength={120} /></label><label>رقم الهاتف<input name="phone" required inputMode="tel" autoComplete="tel" /></label><label>الكمية<input name="quantity" required type="number" min={1} max={10} defaultValue={1} /></label><button className="button button-light">متابعة إلى الدفع</button>{error && <p role="alert">{error}</p>}</form>;
}
