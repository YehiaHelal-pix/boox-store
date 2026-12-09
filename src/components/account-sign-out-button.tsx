'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthClient } from '@/lib/auth/client';

export function AccountSignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function signOut() {
    setBusy(true);
    setMessage('');
    try {
      const result = await getAuthClient().signOut();
      if (result.error) {
        setMessage('تعذر تسجيل الخروج. حاول مرة أخرى.');
        return;
      }
      router.push('/');
      router.refresh();
    } catch {
      setMessage('تعذر تسجيل الخروج. حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  return <div>
    <button className="button button-outline" type="button" disabled={busy} onClick={signOut}>
      {busy ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج'}
    </button>
    {message && <p role="alert">{message}</p>}
  </div>;
}
