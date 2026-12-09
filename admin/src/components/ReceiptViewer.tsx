'use client';
import { useEffect, useState } from 'react';
export function ReceiptViewer({ id }: { id: string }) {
  const [url, setUrl] = useState(''),
    [type, setType] = useState(''),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let objectUrl = '';
    let cancelled = false;
    setLoading(true);
    setError('');
    fetch(`/api/admin/orders/${id}/payment`)
      .then(async (r) => {
        if (!r.ok) throw new Error('تعذر تحميل الإيصال.');
        const t = r.headers.get('content-type') || '';
        if (
          ![
            'image/jpeg',
            'image/png',
            'image/webp',
            'application/pdf',
          ].includes(t)
        )
          throw new Error('نوع الملف غير مدعوم.');
        const blob = await r.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) {
          setUrl(objectUrl);
          setType(t);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'تعذر تحميل الإيصال.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, attempt]);
  if (loading) return <p>جارٍ تحميل الإيصال…</p>;
  if (error)
    return (
      <div>
        <p>{error}</p>
        <button onClick={() => setAttempt((n) => n + 1)}>إعادة المحاولة</button>
      </div>
    );
  return type === 'application/pdf' ? (
    <a className="button" href={url} target="_blank" rel="noreferrer">
      فتح ملف PDF
    </a>
  ) : (
    <img
      src={url}
      alt="إيصال التحويل"
      style={{ maxWidth: '100%', maxHeight: 600, objectFit: 'contain' }}
    />
  );
}
