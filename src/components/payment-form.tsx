'use client';
import { useState } from 'react';
export function PaymentForm({ orderNumber }: { orderNumber: string }) {
  const [message, setMessage] = useState('');
  async function submit(form: FormData) {
    setMessage('');
    const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/payment`, { method: 'POST', body: form });
    const result: unknown = await response.json();
    setMessage(response.ok && result && typeof result === 'object' && 'status' in result ? 'تم استلام إثبات الدفع، والطلب بانتظار تأكيد المتجر.' : 'تعذر إرسال الإثبات. تحقق من البيانات والملف وحاول مرة أخرى.');
  }
  return <form action={submit} className="store-form"><label>رقم الهاتف المستخدم في الطلب<input name="customerPhone" required inputMode="tel" autoComplete="tel" /></label><label>مرجع المعاملة<input name="transactionReference" required minLength={1} maxLength={200} /></label><label>صورة الإيصال أو PDF<input name="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required /></label><button className="button button-light">إرسال الإثبات</button>{message && <p role="status">{message}</p>}</form>;
}
