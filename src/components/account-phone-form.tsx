'use client';

import { useState, type FormEvent } from 'react';
import { normalizeEgyptianPhone } from '@/lib/phone';

export function AccountPhoneForm({ initialPhone }: { initialPhone: string | null }) {
  const [phone, setPhone] = useState(initialPhone ?? '');
  const [savedPhone, setSavedPhone] = useState(initialPhone);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeEgyptianPhone(phone);
    if (!normalized) {
      setMessage('أدخل رقم هاتف مصري صحيحاً.');
      return;
    }
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/profile/phone', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ phone: normalized }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const error = result && typeof result === 'object' && 'error' in result && typeof result.error === 'string'
          ? result.error
          : 'تعذر حفظ رقم الهاتف الآن.';
        setMessage(error);
        return;
      }
      setPhone(normalized);
      setSavedPhone(normalized);
      setMessage('تم حفظ رقم الهاتف بنجاح.');
    } catch {
      setMessage('تعذر الاتصال الآن. حاول مرة أخرى.');
    } finally {
      setSaving(false);
    }
  }

  return <>
    <form className="store-form" onSubmit={submit}>
      <label>رقم الهاتف<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
      <button className="button button-light" type="submit" disabled={saving}>{saving ? 'جارٍ الحفظ…' : 'حفظ رقم الهاتف'}</button>
    </form>
    {savedPhone && <p>رقم الهاتف المحفوظ: <span dir="ltr">{savedPhone}</span></p>}
    {message && <p role="status" aria-live="polite">{message}</p>}
  </>;
}
