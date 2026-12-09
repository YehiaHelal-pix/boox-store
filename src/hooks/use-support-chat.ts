'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupportConversationStatus, SupportMessage } from '@/types/database';

interface StoredIdentity { phone: string; name: string }
interface StoredChat { id: string; identity: StoredIdentity }
interface ApiError { error?: string }
interface StartResult { conversation: { id: string; status: SupportConversationStatus }; phone: string }
interface PollResult { messages: SupportMessage[]; status: SupportConversationStatus }
interface SendResult { customerMessage: SupportMessage; reply: SupportMessage | null; status: SupportConversationStatus }

const STORAGE_KEY = 'boox-support-chat-v1';

async function readJson<T>(response: Response): Promise<T> {
  const result: unknown = await response.json();
  if (!response.ok) throw new Error(result && typeof result === 'object' && 'error' in result && typeof (result as ApiError).error === 'string' ? (result as ApiError).error : 'تعذر إكمال الطلب.');
  return result as T;
}

function validStored(value: unknown): StoredChat | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Partial<StoredChat>;
  if (typeof item.id !== 'string' || !item.identity || typeof item.identity.phone !== 'string' || typeof item.identity.name !== 'string') return null;
  return { id: item.id, identity: item.identity };
}

export function useSupportChat(isOpen: boolean) {
  const [chat, setChat] = useState<StoredChat | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [status, setStatus] = useState<SupportConversationStatus | null>(null);
  const [identityRequired, setIdentityRequired] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const cursorRef = useRef<string | undefined>(undefined);

  const saveChat = useCallback((value: StoredChat) => {
    setChat(value);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  }, []);

  const poll = useCallback(async (current: StoredChat, initial = false) => {
    const result = await readJson<PollResult>(await fetch(`/api/chat/conversations/${encodeURIComponent(current.id)}/poll`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone: current.identity.phone, ...(initial ? {} : cursorRef.current ? { after: cursorRef.current } : {}) }),
    }));
    setStatus(result.status);
    setMessages((previous) => {
      const byId = new Map((initial ? [] : previous).map((message) => [message.id, message]));
      for (const message of result.messages) byId.set(message.id, message);
      const merged = [...byId.values()].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime() || a.id.localeCompare(b.id));
      const last = merged.at(-1);
      if (last) cursorRef.current = btoa(unescape(encodeURIComponent(JSON.stringify([new Date(last.created_at).toISOString(), last.id])))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
      return merged;
    });
  }, []);

  const begin = useCallback(async (identity?: StoredIdentity) => {
    setLoading(true); setError('');
    try {
      const result = await readJson<StartResult>(await fetch('/api/chat/conversations', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(identity ?? {}),
      }));
      const next: StoredChat = { id: result.conversation.id, identity: { phone: result.phone, name: identity?.name ?? '' } };
      saveChat(next); setIdentityRequired(false); cursorRef.current = undefined;
      await poll(next, true);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'تعذر بدء المحادثة الآن.';
      if (!identity && message.includes('أدخل الاسم ورقم هاتف')) setIdentityRequired(true);
      else setError(message);
    } finally { setLoading(false); }
  }, [poll, saveChat]);

  useEffect(() => {
    if (!isOpen || chat) return;
    try {
      const saved = validStored(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
      if (saved) { setChat(saved); return; }
    } catch { localStorage.removeItem(STORAGE_KEY); }
    void begin();
  }, [begin, chat, isOpen]);

  useEffect(() => {
    if (!isOpen || !chat) return;
    void poll(chat).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'تعذر تحديث المحادثة.'));
    const timer = window.setInterval(() => {
      void poll(chat).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'تعذر تحديث المحادثة.'));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [chat, isOpen, poll]);

  const send = useCallback(async (body: string) => {
    if (!chat || status === 'closed') return;
    setLoading(true); setError('');
    try {
      const result = await readJson<SendResult>(await fetch(`/api/chat/conversations/${encodeURIComponent(chat.id)}/messages`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone: chat.identity.phone, body }),
      }));
      setMessages((previous) => [...previous, result.customerMessage, ...(result.reply ? [result.reply] : [])]);
      setStatus(result.status);
      const last = result.reply ?? result.customerMessage;
      cursorRef.current = btoa(unescape(encodeURIComponent(JSON.stringify([new Date(last.created_at).toISOString(), last.id])))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'تعذر إرسال الرسالة.'); }
    finally { setLoading(false); }
  }, [chat, status]);

  const startNew = useCallback(() => {
    setChat(null); setMessages([]); setStatus(null); cursorRef.current = undefined;
    localStorage.removeItem(STORAGE_KEY); setIdentityRequired(false);
    void begin();
  }, [begin]);

  return { chat, messages, status, identityRequired, loading, error, begin, send, startNew };
}
