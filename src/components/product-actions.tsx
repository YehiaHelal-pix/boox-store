'use client';
import Link from 'next/link';
import { useState } from 'react';

export function ProductActions({ productId, available, purchasable, quoteOnly = false }: { productId: string; available: boolean; purchasable: boolean; quoteOnly?: boolean }) {
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);
  async function join(form: FormData) {
    const response = await fetch(`/api/products/${productId}/waitlist`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ customerName: form.get('name'), customerPhone: form.get('phone') }) });
    setMessage(response.ok ? 'تم تسجيل طلب التنبيه.' : 'تعذر تسجيل الطلب الآن.');
    setOpen(false);
  }
  async function requestQuote(form: FormData) {
    const response = await fetch('/api/leads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId, customerName: form.get('name'), customerPhone: form.get('phone') }) });
    setMessage(response.ok ? 'تم إرسال طلب عرض السعر.' : 'تعذر إرسال الطلب الآن.');
    setOpen(false);
  }
  if (!available) return <div><button className="button button-light" type="button" onClick={() => setOpen(!open)} aria-label="نبّهني لما يتوفر"><span className="visually-hidden">نبّهني لما يتوفر</span>◉</button>{open && <form action={join} className="waitlist-form"><label>الاسم<input name="name" required minLength={2} maxLength={120} /></label><label>رقم الهاتف<input name="phone" required inputMode="tel" /></label><button className="button button-light">تسجيل التنبيه</button></form>}{message && <p role="status">{message}</p>}</div>;
  if (quoteOnly) return <div><button className="button button-light" type="button" onClick={() => setOpen(!open)}>اطلب عرض سعر</button>{open && <form action={requestQuote} className="waitlist-form"><label>الاسم<input name="name" required minLength={2} maxLength={120} /></label><label>رقم الهاتف<input name="phone" required inputMode="tel" /></label><button className="button button-light">إرسال الطلب</button></form>}{message && <p role="status">{message}</p>}</div>;
  if (!purchasable) return null;
  return <Link className="button button-gradient" href={`/checkout?productId=${encodeURIComponent(productId)}`}>اطلب الآن</Link>;
}
