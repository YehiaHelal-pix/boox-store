'use client';
import { useState } from 'react';
type Message = { id: string; role: string; body: string; created_at: string };
export function SupportThread({
  id,
  initialMessages,
}: {
  id: string;
  initialMessages: Message[];
}) {
  const [messages, setMessages] = useState(initialMessages),
    [body, setBody] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false);
  async function act(path: string, payload?: unknown) {
    setBusy(true);
    setNotice('');
    try {
      const r = await fetch(`/api/admin/support/conversations/${id}/${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payload ? JSON.stringify(payload) : '{}',
      });
      const d = await r.json();
      if (!r.ok) {
        setNotice(d.error || 'تعذر تنفيذ الإجراء.');
        return;
      }
      if (path === 'reply') {
        setMessages([...messages, d]);
        setBody('');
        setNotice('تم إرسال الرد.');
      } else {
        setNotice('تم تحديث المحادثة.');
        location.reload();
      }
    } catch {
      setNotice('تعذر الاتصال.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      {messages.map((m) => (
        <article className="card" key={m.id}>
          <strong>
            {m.role === 'admin'
              ? 'فريق المتجر'
              : m.role === 'customer'
                ? 'العميل'
                : 'النظام'}
          </strong>
          <p>{m.body}</p>
          <small className="muted">
            {new Date(m.created_at).toLocaleString('ar-EG')}
          </small>
        </article>
      ))}
      <label>
        الرد
        <textarea
          minLength={1}
          maxLength={4000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        {body.length}/4000
      </label>
      <button disabled={busy} onClick={() => act('reply', { body })}>
        إرسال الرد
      </button>
      <div className="row">
        <button disabled={busy} onClick={() => act('takeover')}>
          استلام المحادثة
        </button>
        <button disabled={busy} onClick={() => act('close')}>
          إغلاق المحادثة
        </button>
      </div>
      <p aria-live="polite">{notice}</p>
    </section>
  );
}
