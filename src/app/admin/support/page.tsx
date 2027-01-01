'use client'

// Owner support inbox: automatic-reply conversations, handoffs to a
// human, and manual replies. Server-gated by src/app/admin/layout.tsx
// (requireAdminPage) and every API route re-checks requireAdminApiAccess
// via runAdminSupport — this page alone grants nothing.
import { useCallback, useEffect, useState } from 'react'
import { MessagesSquare, RefreshCw, Send, UserRound } from 'lucide-react'

type Conversation = {
  id: string
  customer_phone: string
  customer_name: string | null
  status: 'active' | 'handed_off' | 'closed'
  language: string
  updated_at: string
  message_count?: number | string
}
type Message = { id: string; role: string; body: string; created_at: string }

const STATUS_LABEL: Record<Conversation['status'], string> = {
  active: 'رد تلقائي',
  handed_off: 'محتاجة ردك',
  closed: 'مغلقة',
}

const STATUS_BADGE: Record<Conversation['status'], string> = {
  active: 'adm-badge-ok',
  handed_off: 'adm-badge-warn',
  closed: 'adm-badge-muted',
}

export default function AdminSupportPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selected, setSelected] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [reply, setReply] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/support/conversations?limit=50', { cache: 'no-store' })
      if (!response.ok) throw new Error('load')
      setConversations((await response.json()) as Conversation[])
      setError(null)
    } catch {
      setError('تعذر تحميل المحادثات. جرّب التحديث.')
    }
  }, [])

  useEffect(() => { void load() }, [load])

  async function open(conversation: Conversation) {
    setSelected(conversation)
    setMessages([])
    try {
      const response = await fetch(`/api/admin/support/conversations/${conversation.id}?limit=100`, { cache: 'no-store' })
      if (!response.ok) throw new Error('load')
      const data = (await response.json()) as { messages?: Message[] }
      setMessages(data.messages ?? [])
    } catch {
      setError('تعذر تحميل رسائل المحادثة.')
    }
  }

  async function sendReply() {
    if (!selected || !reply.trim() || sending) return
    setSending(true)
    try {
      const response = await fetch(`/api/admin/support/conversations/${selected.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: reply.trim() }),
      })
      if (!response.ok) throw new Error('send')
      setReply('')
      await open({ ...selected, status: 'handed_off' })
      await load()
    } catch {
      setError('تعذر إرسال الرد.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div dir="rtl" className="adm-page">
      <div className="admin-overview-heading">
        <div>
          <p className="adm-eyebrow">Boox Admin</p>
          <h1>رسائل خدمة العملاء</h1>
          <p className="admin-muted">الرد التلقائي بيرد من بيانات المتجر، والمحادثات اللي محتاجة إنسان بتظهر هنا.</p>
        </div>
        <button className="admin-refresh" type="button" onClick={() => void load()}>
          <RefreshCw size={17} /> تحديث
        </button>
      </div>
      {error && <p className="adm-error" role="alert">{error}</p>}
      {/* Responsive: one column on the owner's phone, two on desktop. */}
      <div className="grid grid-cols-1 md:grid-cols-[minmax(240px,360px)_1fr] gap-4 items-start">
        <section className="admin-surface" aria-label="المحادثات">
          {conversations.length === 0 ? (
            <div className="adm-empty"><MessagesSquare /><p>لا توجد محادثات بعد.</p></div>
          ) : conversations.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              onClick={() => void open(conversation)}
              aria-pressed={selected?.id === conversation.id}
              className="adm-conv"
            >
              <span className="adm-conv-avatar"><UserRound size={22} /></span>
              <span className="adm-conv-main">
                <strong>{conversation.customer_name || conversation.customer_phone}</strong>
                <span className="admin-muted">{conversation.customer_phone}</span>
              </span>
              <span className={`adm-badge ${STATUS_BADGE[conversation.status]}`}>{STATUS_LABEL[conversation.status]}</span>
            </button>
          ))}
        </section>
        <section className="admin-surface" aria-label="المحادثة المختارة">
          {!selected ? (
            <div className="adm-empty"><MessagesSquare /><p>اختر محادثة لعرض رسائلها والرد عليها.</p></div>
          ) : (
            <>
              <h2>{selected.customer_name || selected.customer_phone} <span className={`adm-badge ${STATUS_BADGE[selected.status]}`}>{STATUS_LABEL[selected.status]}</span></h2>
              <div className="adm-thread">
                {messages.map((message) => (
                  <p
                    key={message.id}
                    className={`adm-msg ${message.role === 'customer' ? 'adm-msg-customer' : message.role === 'admin' ? 'adm-msg-admin' : 'adm-msg-bot'}`}
                  >
                    <strong>{message.role === 'customer' ? 'العميل' : message.role === 'admin' ? 'أنت' : 'الرد التلقائي'}</strong>
                    {message.body}
                  </p>
                ))}
              </div>
              {selected.status !== 'closed' && (
                <div className="flex flex-wrap gap-2.5">
                  <input
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    placeholder="اكتب ردك للعميل…"
                    aria-label="رد المالك"
                    style={{ flex: '1 1 200px', minWidth: 0 }}
                    onKeyDown={(event) => { if (event.key === 'Enter') void sendReply() }}
                  />
                  <button type="button" className="adm-btn-primary" onClick={() => void sendReply()} disabled={sending || !reply.trim()}>
                    <Send size={16} /> إرسال
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
