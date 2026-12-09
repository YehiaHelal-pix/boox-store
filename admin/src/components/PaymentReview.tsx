'use client';
import { useState } from 'react';
import { ReceiptViewer } from '@/components/ReceiptViewer';
export function PaymentReview({
  id,
  hasReceipt,
}: {
  id: string;
  hasReceipt: boolean;
}) {
  const [reason, setReason] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  async function decide(decision: 'verified' | 'rejected') {
    if (decision === 'rejected' && (!reason.trim() || reason.length > 1000)) {
      setMessage('سبب الرفض مطلوب، حتى 1000 حرف.');
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/orders/${id}/payment`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ decision, rejection_reason: reason }),
      });
      const data = await r.json();
      setMessage(
        r.ok ? 'تم تحديث حالة الطلب.' : data.error || 'تعذر تحديث الطلب.',
      );
      if (r.ok) location.reload();
    } catch {
      setMessage('تعذر الاتصال. حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>إثبات الدفع</h2>
      {hasReceipt ? <ReceiptViewer id={id} /> : <p>لا يوجد إيصال.</p>}
      <label>
        سبب الرفض
        <textarea
          maxLength={1000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <span className="muted">{reason.length}/1000</span>
      </label>
      <div className="row">
        <button disabled={busy} onClick={() => decide('verified')}>
          تأكيد الدفع
        </button>
        <button disabled={busy} onClick={() => decide('rejected')}>
          رفض الإثبات
        </button>
      </div>
      <p aria-live="polite">{message}</p>
    </section>
  );
}
