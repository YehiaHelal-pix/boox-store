'use client';

import { useState } from 'react';
import { getAuthClient } from '@/lib/auth/client';

export function LoginForm() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setError('');
    const email = String(form.get('email') || '');
    const password = String(form.get('password') || '');

    try {
      const result = await getAuthClient().signIn.email({ email, password });
      if (result.error) {
        setError('تعذر تسجيل الدخول. راجع البيانات وحاول مرة أخرى.');
        return;
      }
      window.location.assign('/');
    } catch {
      setError('تعذر تسجيل الدخول. راجع البيانات وحاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form action={submit} className="panel">
      <h2>تسجيل الدخول</h2>
      <label>
        البريد الإلكتروني
        <input name="email" type="email" required autoComplete="username" />
      </label>
      <label>
        كلمة المرور
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
      </label>
      <button disabled={busy}>تسجيل الدخول</button>
      <p aria-live="polite">{error}</p>
    </form>
  );
}
