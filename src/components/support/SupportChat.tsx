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
  isEphemeralConversationId,
  sendChatMessage,
  type ChatMessageItem,
} from '@/lib/support/client'
import { normalizeDigits } from '@/lib/support/normalize'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'
import { Headphones, Send } from 'lucide-react'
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

// Raw links never render inside a bubble; the WhatsApp button below
// the conversation is the one clear action instead.
function cleanBubble(body: string): string {
  return body.replace(/:?\s*https:\/\/wa\.me\/\S+/g, '').trim()
}

function localId(): string {
  return `local-${Date.now()}-${Math.floor(Math.random() * 1000)}`
}

export default function SupportChat({ productName }: { productName?: string | null }) {
  const siteLanguage = useSiteLanguage()
  const [lang, setLang] = useState<SupportLanguage>('ar')
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [phoneSet, setPhoneSet] = useState(false)
  const [phoneError, setPhoneError] = useState('')
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessageItem[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [handedOff, setHandedOff] = useState(false)
  // Degraded mode: nothing was saved and no team handoff happened.
  const [notSaved, setNotSaved] = useState(false)
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null)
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

  useEffect(() => { setLang(siteLanguage) }, [siteLanguage])

  useEffect(() => {
    const onQuestion = (event: Event) => {
      const question = (event as CustomEvent<string>).detail
      if (typeof question !== 'string') return
      setInput(question)
      requestAnimationFrame(() => document.getElementById('care-message-input')?.focus({ preventScroll: true }))
    }
    window.addEventListener('boox-care-question', onQuestion)
    return () => window.removeEventListener('boox-care-question', onQuestion)
  }, [])

  // Restore a previous conversation from this device.
  useEffect(() => {
    let savedConversation = window.localStorage.getItem(STORAGE_CONVERSATION)
    if (isEphemeralConversationId(savedConversation)) {
      window.localStorage.removeItem(STORAGE_CONVERSATION)
      savedConversation = null
    }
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
          setHandedOff(data.status === 'handed_off')
        })
        .catch(() => {
          // A failed restore just starts a fresh chat; the stored id
          // stays and the next send will surface the real error.
          setConversationId(null)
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
    if (!conversationId || isEphemeralConversationId(conversationId) || !phone) return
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
          setHandedOff(data.status === 'handed_off')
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

  const send = useCallback(
    async (body: string) => {
      const trimmed = body.trim()
      if (!trimmed || sending || !phoneSet) return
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
          history: messagesRef.current,
        })
        if (result.persisted && !isEphemeralConversationId(result.conversation_id)) {
          if (!conversationId) {
            setConversationId(result.conversation_id)
            window.localStorage.setItem(STORAGE_CONVERSATION, result.conversation_id)
          }
          setNotSaved(false)
          setHandedOff(result.handoff)
        } else {
          // Not saved: no team banner, no stored id, WhatsApp instead.
          setNotSaved(true)
          setWhatsappUrl(result.whatsapp_url)
          setHandedOff(false)
        }
        setMessages((prev) => [
          ...prev,
          {
            id: localId(),
            role: 'system',
            body: result.reply,
            created_at: new Date().toISOString(),
            source_ref: result.source_ref,
          },
        ])
      } catch (err) {
        setMessages((prev) => prev.filter((message) => message.id !== optimistic.id))
        setError(err instanceof Error ? err.message : text.sendError)
        setInput(trimmed)
      } finally {
        setSending(false)
      }
    },
    [conversationId, lang, name, phone, phoneSet, sending, text.sendError],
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
    <div dir={dir} className="care-chat-content">
      <div className="care-chat-heading">
        <span className="care-chat-avatar"><Headphones size={22} aria-hidden="true" /></span>
        <div><h2>{lang === 'ar' ? 'محادثة بوكس ستور' : 'Boox Store chat'}</h2>
          <p>{lang === 'ar' ? 'اسألنا وفريق المتجر يقدر يكمل معاك' : 'Ask a question and the store team can follow up'}</p></div>
      </div>

      {productName && (
        <p className="text-white/50 text-sm">
          {text.contextAbout} <span className="text-white font-semibold">{productName}</span>
        </p>
      )}

      {!phoneSet ? (
        <form
          className="care-start-form"
          onSubmit={(event) => {
            event.preventDefault()
            startChat()
          }}
        >
          <label className="care-field">
            <span className="text-white/70 text-sm font-semibold">{text.phoneLabel}</span>
            <input
              id="care-message-input"
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="01XXXXXXXXX"
              className="care-input"
            />
          </label>
          {phoneError && <p className="text-red-400 text-sm">{phoneError}</p>}
          <label className="care-field">
            <span className="text-white/70 text-sm font-semibold">{text.nameLabel}</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="care-input"
            />
          </label>
          <button
            type="submit"
            className="care-submit"
          >
            {text.start}
          </button>
        </form>
      ) : (
        <>
          {handedOff && !notSaved && (
            <p className="bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm rounded-xl px-4 py-3">
              {text.handoff}
            </p>
          )}
          {notSaved && (
            <div className="care-not-saved" role="status">
              <span>{lang === 'ar' ? 'المحادثة دي مش محفوظة عند المتجر لسه — كلّم فريق المتجر مباشرة للتأكيد.' : 'This chat is not saved with the store yet — message the store team directly to confirm.'}</span>
              {whatsappUrl && (
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className="care-whatsapp-button">
                  {lang === 'ar' ? 'واتساب المتجر' : 'Store WhatsApp'}
                </a>
              )}
            </div>
          )}

          <div
            ref={listRef}
            className="care-message-list" role="log" aria-live="polite"
          >
            {loading && messages.length === 0 ? (
              <div className="flex items-center justify-center py-10">
                <span className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              </div>
            ) : (
              <>
                {hasMore && (
                  <button
                    type="button"
                    onClick={loadOlder}
                    disabled={loading}
                    className="self-center text-white/50 hover:text-white text-xs font-semibold px-3 py-1.5 rounded-full border border-white/10 bg-white/5 transition-colors disabled:opacity-40"
                  >
                    {text.loadOlder}
                  </button>
                )}
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={'care-bubble ' + (message.role === 'customer' ? 'is-customer' : 'is-store')}
                  >
                    {message.role !== 'customer' && (
                      <p className="text-white/40 text-xs font-semibold mb-1">{text.title}</p>
                    )}
                    {message.role === 'customer' ? message.body : cleanBubble(message.body)}
                  </div>
                ))}
                {sending && (
                  <div className="self-start bg-white/5 border border-white/10 rounded-2xl px-4 py-3">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin inline-block" />
                  </div>
                )}
              </>
            )}
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <div className="care-quick-replies">
            {(lang === 'ar' ? QUICK_AR : QUICK_EN).map((quick) => (
              <button
                key={quick}
                type="button"
                disabled={sending}
                onClick={() => void send(quick)}
                className="care-quick"
              >
                {quick}
              </button>
            ))}
          </div>

          <form
            className="care-composer"
            onSubmit={(event) => {
              event.preventDefault()
              void send(input)
            }}
          >
            <input
              id="care-message-input"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={text.placeholder}
              className="care-input"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="care-submit"
            >
              <Send size={17} aria-hidden="true" /> {text.send}
            </button>
          </form>
        </>
      )}
    </div>
  )
}
