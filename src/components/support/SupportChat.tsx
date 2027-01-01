// Customer support chat: deterministic rules and live store data, with admin handoff.
//
// The customer identifies with a phone number (the store's identity,
// as everywhere else), then chats. The assistant answers instantly
// from live store data; when it hands off, the thread stays open and
// polls for the admin's reply while the page is visible
// section. Arabic + English, RTL/LTR, zero emoji, midnight + red
// (red for the primary send action only).

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  fetchConversationHistory,
  sendChatMessage,
  type ChatMessageItem,
  type ConversationResponse,
  SupportApiError,
} from '@/lib/support/client'
import { normalizeDigits } from '@/lib/support/normalize'
import type { SupportLanguage } from '@/types/database'

const STORAGE_CONVERSATION = 'boox-support-conversation-id'
const STORAGE_PHONE = 'boox-support-phone'
const STORAGE_NAME = 'boox-support-name'

const QUICK_AR = [
  'بكام الجهاز ده؟',
  'متاح منه لون تاني؟',
  'عايز أتابع طلبي',
  'إيه شروط الضمان؟',
  'عايز أكلم موظف',
]
const QUICK_EN = [
  'How much is this device?',
  'Is another colour available?',
  'I want to track my order',
  'What is the warranty?',
  'I want to talk to an agent',
]

type UiText = {
  title: string
  subtitle: string
  placeholder: string
  phoneLabel: string
  nameLabel: string
  start: string
  send: string
  handoff: string
  closed: string
  newConversation: string
  restoreError: string
  closedDuringSend: string
  loadOlder: string
  phoneError: string
  sendError: string
  contextAbout: string
}

const UI_TEXT: Record<SupportLanguage, UiText> = {
  ar: {
    title: 'خدمة عملاء Boox Store',
    subtitle: 'اكتب بالعامية المصرية أو الفصحى أو English. ولو السؤال محتاج تأكيد، فريق المتجر هيكمل معاك هنا.',
    placeholder: 'اكتب رسالتك...',
    phoneLabel: 'رقم الهاتف',
    nameLabel: 'الاسم (اختياري)',
    start: 'ابدأ المحادثة',
    send: 'إرسال',
    handoff: 'محادثتك بقت عند فريق المتجر، وكل التفاصيل اللي قلتها ظاهرة لهم. أول ما يردوا هتلاقي الرد هنا.',
    closed: 'تم إغلاق المحادثة دي بواسطة فريق المتجر. تقدر تبدأ محادثة جديدة في أي وقت.',
    newConversation: 'بدء محادثة جديدة',
    restoreError: 'تعذر استعادة المحادثة السابقة. ابدأ محادثة جديدة للمتابعة؛ بيانات المحادثة السابقة لم تُحذف من سجل المتجر.',
    closedDuringSend: 'المحادثة اتقفلت أثناء إرسال رسالتك. تقدر تبدأ محادثة جديدة.',
    loadOlder: 'عرض رسائل أقدم',
    phoneError: 'اكتب رقم هاتف صحيح (11 رقم يبدأ بـ 01)',
    sendError: 'تعذر إرسال الرسالة — حاول مرة تانية',
    contextAbout: 'بتسأل عن:',
  },
  en: {
    title: 'Boox Store Customer Service',
    subtitle: 'Write in English or Arabic. If a question needs store confirmation, the team can continue with you here.',
    placeholder: 'Type your message...',
    phoneLabel: 'Phone number',
    nameLabel: 'Name (optional)',
    start: 'Start chatting',
    send: 'Send',
    handoff: 'Your conversation is with the store team, and they can see the details you shared. Their reply will appear here.',
    closed: 'The store team has closed this conversation. You can start a new one at any time.',
    newConversation: 'Start a new conversation',
    restoreError: 'We could not restore the previous conversation. Start a new one to continue; the previous conversation remains in the store record.',
    closedDuringSend: 'The conversation was closed while your message was being sent. You can start a new one.',
    loadOlder: 'Load older messages',
    phoneError: 'Enter a valid phone number (11 digits starting with 01)',
    sendError: 'Could not send the message — please try again',
    contextAbout: 'Asking about:',
  },
}

function isValidEgyptianPhone(raw: string): boolean {
  const digits = normalizeDigits(raw).replace(/\D/g, '')
  return /^01[0-9]{9}$/.test(digits)
}

function localId(): string {
  return `local-${Date.now()}-${Math.floor(Math.random() * 1000)}`
}

export default function SupportChat({ productName }: { productName?: string | null }) {
  const [lang, setLang] = useState<SupportLanguage>('ar')
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [phoneSet, setPhoneSet] = useState(false)
  const [phoneError, setPhoneError] = useState('')
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessageItem[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [conversationStatus, setConversationStatus] = useState<ConversationResponse['status'] | null>(null)
  const [restoreFailed, setRestoreFailed] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [restored, setRestored] = useState(false)

  const listRef = useRef<HTMLDivElement>(null)
  const messagesRef = useRef<ChatMessageItem[]>([])
  messagesRef.current = messages

  const text = UI_TEXT[lang]
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  // Restore a previous conversation from this device.
  useEffect(() => {
    const savedConversation = window.localStorage.getItem(STORAGE_CONVERSATION)
    const savedPhone = window.localStorage.getItem(STORAGE_PHONE)
    const savedName = window.localStorage.getItem(STORAGE_NAME)
    if (savedConversation && savedPhone) {
      setConversationId(savedConversation)
      setPhone(savedPhone)
      if (savedName) setName(savedName)
      setPhoneSet(true)
      setLoading(true)
      fetchConversationHistory({ conversationId: savedConversation, phone: savedPhone })
        .then((data) => {
          setMessages(data.messages)
          setHasMore(data.has_more_messages)
          setLang(data.language)
          setConversationStatus(data.status)
        })
        .catch(() => {
          // Keep the stored id so a transient network problem does not
          // silently discard the customer's ability to restore history.
          setConversationId(null)
          setRestoreFailed(true)
        })
        .finally(() => {
          setLoading(false)
          setRestored(true)
        })
    } else {
      setRestored(true)
    }
  }, [])

  // Prefill the question when the chat opened from a product.
  useEffect(() => {
    if (productName && restored && messages.length === 0) {
      setInput(lang === 'ar' ? `سعر ${productName}؟` : `How much is ${productName}?`)
    }
    // Runs once after restore; the language toggle must not rewrite it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restored])

  // Keep the latest message visible.
  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages])

  // Poll quickly while visible; back off in hidden tabs and refresh on return.
  useEffect(() => {
    if (!conversationId || !phone) return
    let inFlight = false
    const refresh = () => {
      if (document.visibilityState !== 'visible' || inFlight) return
      inFlight = true
      fetchConversationHistory({ conversationId, phone })
        .then((data) => {
          const current = messagesRef.current
          const lastCurrent = current[current.length - 1]?.id
          const lastFetched = data.messages[data.messages.length - 1]?.id
          if (data.messages.length !== current.length || lastCurrent !== lastFetched) {
            setMessages(data.messages)
            setHasMore(data.has_more_messages)
          }
          setConversationStatus(data.status)
        })
        .catch(() => {
          // Polling is best-effort; the next tick retries.
        })
        .finally(() => {
          inFlight = false
        })
    }
    refresh()
    const timer = window.setInterval(refresh, 4_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [conversationId, phone])

  const startChat = useCallback(() => {
    if (!isValidEgyptianPhone(phone)) {
      setPhoneError(text.phoneError)
      return
    }
    setPhoneError('')
    const cleanPhone = normalizeDigits(phone).replace(/\D/g, '')
    setPhone(cleanPhone)
    window.localStorage.setItem(STORAGE_PHONE, cleanPhone)
    if (name.trim()) window.localStorage.setItem(STORAGE_NAME, name.trim())
    setPhoneSet(true)
  }, [phone, name, text.phoneError])

  const startNewConversation = useCallback(() => {
    window.localStorage.removeItem(STORAGE_CONVERSATION)
    setConversationId(null)
    setMessages([])
    setHasMore(false)
    setConversationStatus(null)
    setRestoreFailed(false)
    setInput('')
    setError('')
  }, [])

  const send = useCallback(
    async (body: string) => {
      const trimmed = body.trim()
      if (!trimmed || sending || !phoneSet || restoreFailed || conversationStatus === 'closed') return
      setError('')
      setSending(true)
      const optimistic: ChatMessageItem = {
        id: localId(),
        role: 'customer',
        body: trimmed,
        created_at: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, optimistic])
      setInput('')
      try {
        const result = await sendChatMessage({
          conversationId,
          phone,
          name: name.trim() || null,
          message: trimmed,
          language: lang,
        })
        if (!conversationId) {
          setConversationId(result.conversation_id)
          window.localStorage.setItem(STORAGE_CONVERSATION, result.conversation_id)
        }
        setMessages((prev) => [
          ...prev,
          {
            id: localId(),
            role: 'system',
            body: result.reply,
            created_at: new Date().toISOString(),
          },
        ])
        setConversationStatus(result.handoff ? 'handed_off' : 'active')
      } catch (err) {
        setMessages((prev) => prev.filter((message) => message.id !== optimistic.id))
        if (err instanceof SupportApiError && err.status === 409 && conversationId) {
          try {
            const latest = await fetchConversationHistory({ conversationId, phone })
            setMessages(latest.messages)
            setHasMore(latest.has_more_messages)
            setConversationStatus(latest.status)
            setError(latest.status === 'closed' ? text.closedDuringSend : err.message)
          } catch {
            setError(err.message)
          }
        } else {
          setError(err instanceof Error ? err.message : text.sendError)
        }
        setInput(trimmed)
      } finally {
        setSending(false)
      }
    },
    [conversationId, conversationStatus, lang, name, phone, phoneSet, restoreFailed, sending, text.closedDuringSend, text.sendError],
  )

  const loadOlder = useCallback(async () => {
    if (!conversationId || !phone || messages.length === 0) return
    setLoading(true)
    try {
      const oldest = messages[0]
      if (!oldest) return
      const data = await fetchConversationHistory({
        conversationId,
        phone,
        before: oldest.created_at,
      })
      setMessages((prev) => [...data.messages, ...prev])
      setHasMore(data.has_more_messages)
    } catch (err) {
      setError(err instanceof Error ? err.message : text.sendError)
    } finally {
      setLoading(false)
    }
  }, [conversationId, messages, phone, text.sendError])

  if (!restored) {
    return (
      <div className="flex items-center justify-center py-20">
        <span className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div dir={dir} className="w-full max-w-2xl mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white font-bold text-xl">{text.title}</h1>
          <p className="text-white/50 text-sm mt-1">{text.subtitle}</p>
        </div>
        <div className="flex gap-1 rounded-full border border-white/10 bg-white/5 p-1">
          <button
            type="button"
            onClick={() => setLang('ar')}
            aria-pressed={lang === 'ar'}
            className={`w-9 h-9 rounded-full text-sm font-bold transition-colors ${
              lang === 'ar' ? 'bg-white text-black' : 'text-white/60 hover:text-white'
            }`}
          >
            ع
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            aria-pressed={lang === 'en'}
            className={`w-9 h-9 rounded-full text-sm font-bold transition-colors ${
              lang === 'en' ? 'bg-white text-black' : 'text-white/60 hover:text-white'
            }`}
          >
            E
          </button>
        </div>
      </div>

      {productName && (
        <p className="text-white/50 text-sm">
          {text.contextAbout} <span className="text-white font-semibold">{productName}</span>
        </p>
      )}

      {!phoneSet ? (
        <form
          className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            startChat()
          }}
        >
          <label className="flex flex-col gap-2">
            <span className="text-white/70 text-sm font-semibold">{text.phoneLabel}</span>
            <input
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full bg-[#050507] border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-white/40 transition-colors placeholder:text-white/30"
            />
          </label>
          {phoneError && <p className="text-red-400 text-sm">{phoneError}</p>}
          <label className="flex flex-col gap-2">
            <span className="text-white/70 text-sm font-semibold">{text.nameLabel}</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full bg-[#050507] border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-white/40 transition-colors placeholder:text-white/30"
            />
          </label>
          <button
            type="submit"
            className="rounded-xl py-3 px-4 bg-[#F5F5F7] text-[#050507] font-bold hover:opacity-90 transition-opacity"
          >
            {text.start}
          </button>
        </form>
      ) : (
        <>
          {restoreFailed ? (
            <section
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-5"
            >
              <p className="text-sm leading-relaxed text-amber-200">{text.restoreError}</p>
              <button
                type="button"
                onClick={startNewConversation}
                className="mt-4 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/15"
              >
                {text.newConversation}
              </button>
            </section>
          ) : (
            <>
              {conversationStatus === 'handed_off' && (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-300"
                >
                  {text.handoff}
                </p>
              )}

              {conversationStatus === 'closed' && (
                <section
                  role="status"
                  aria-live="polite"
                  className="rounded-2xl border border-white/10 bg-white/5 p-5"
                >
                  <p className="text-sm leading-relaxed text-white/75">{text.closed}</p>
                </section>
              )}

              <div
                ref={listRef}
                aria-live="polite"
                aria-relevant="additions text"
                className="flex h-[55vh] flex-col gap-3 overflow-y-auto rounded-2xl border border-white/10 bg-white/5 p-4"
              >
                {loading && messages.length === 0 ? (
                  <div className="flex items-center justify-center py-10">
                    <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  </div>
                ) : (
                  <>
                    {hasMore && (
                      <button
                        type="button"
                        onClick={loadOlder}
                        disabled={loading}
                        className="self-center rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/50 transition-colors hover:text-white disabled:opacity-40"
                      >
                        {text.loadOlder}
                      </button>
                    )}
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          message.role === 'customer'
                            ? 'self-end bg-white/10 text-white'
                            : 'self-start border border-white/10 bg-white/5 text-white/90'
                        }`}
                      >
                        {message.role !== 'customer' && (
                          <p className="mb-1 text-xs font-semibold text-white/40">{text.title}</p>
                        )}
                        {message.body}
                      </div>
                    ))}
                    {sending && (
                      <div className="self-start rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      </div>
                    )}
                  </>
                )}
              </div>

              {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

              {conversationStatus === 'closed' ? (
                <button
                  type="button"
                  onClick={startNewConversation}
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 font-semibold text-white transition-colors hover:bg-white/15"
                >
                  {text.newConversation}
                </button>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {(lang === 'ar' ? QUICK_AR : QUICK_EN).map((quick) => (
                      <button
                        key={quick}
                        type="button"
                        disabled={sending}
                        onClick={() => void send(quick)}
                        className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/70 transition-colors hover:border-white/30 hover:text-white disabled:opacity-40"
                      >
                        {quick}
                      </button>
                    ))}
                  </div>

                  <form
                    className="flex gap-2"
                    onSubmit={(event) => {
                      event.preventDefault()
                      void send(input)
                    }}
                  >
                    <input
                      type="text"
                      value={input}
                      onChange={(event) => setInput(event.target.value)}
                      placeholder={text.placeholder}
                      disabled={sending}
                      className="min-w-0 flex-grow rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition-colors placeholder:text-white/30 focus:border-white/40 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || sending}
                      className="rounded-xl bg-[#F5F5F7] px-5 py-3 font-bold text-[#050507] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {text.send}
                    </button>
                  </form>
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
