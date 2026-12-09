'use client';

import { FormEvent, useState } from 'react';
import { useSupportChat } from '@/hooks/use-support-chat';
import styles from './SupportChat.module.css';

interface SupportChatProps { mode?: 'widget' | 'page' }

function statusText(status: string | null, messages: { role: string }[]): string {
  if (status === 'handed_off') return 'يتابع فريق المتجر المحادثة معك';
  if (status === 'closed') return 'المحادثة مغلقة';
  if (messages.at(-1)?.role === 'admin') return 'رد فريق المتجر';
  return 'في انتظار رد فريق المتجر';
}

export function SupportChat({ mode = 'widget' }: SupportChatProps) {
  const [isOpen, setIsOpen] = useState(mode === 'page');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const chat = useSupportChat(isOpen);

  function onIdentitySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void chat.begin({ name: name.trim(), phone: phone.trim() });
  }

  function onMessageSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim();
    if (!text || text.length > 4000 || chat.loading) return;
    setMessage('');
    void chat.send(text);
  }

  const panel = (
    <section className={`${styles.panel} ${mode === 'page' ? styles.fullPage : ''}`} aria-label="محادثة دعم بوكس ستور" aria-live="polite">
      <header className={styles.header}>
        <div><h2>محادثة الدعم</h2><span className={styles.state}>{statusText(chat.status, chat.messages)}</span></div>
        {mode === 'widget' && <button className={styles.close} type="button" onClick={() => setIsOpen(false)} aria-label="إغلاق المحادثة">×</button>}
      </header>
      <div className={styles.messages} aria-live="polite">
        {!chat.messages.length && !chat.identityRequired && <p className={styles.empty}>{chat.loading ? 'جارٍ الاتصال بخدمة العملاء…' : 'اكتب رسالتك وسنساعدك.'}</p>}
        {chat.messages.map((item) => (
          <article className={`${styles.message} ${item.role === 'customer' ? styles.customer : styles.staff}`} key={item.id}>
            <small>{item.role === 'customer' ? 'أنت' : item.role === 'admin' ? 'فريق المتجر' : 'بوكس ستور'}</small>
            {item.body}
          </article>
        ))}
      </div>
      {chat.error && <p className={styles.error} role="alert">{chat.error}</p>}
      {chat.identityRequired ? (
        <form className={`${styles.form} ${styles.identity}`} onSubmit={onIdentitySubmit}>
          <label>الاسم<input className={styles.input} autoComplete="name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label>رقم الهاتف<input className={styles.input} inputMode="tel" autoComplete="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01xxxxxxxxx" /></label>
          <button className={styles.action} disabled={chat.loading}>بدء المحادثة</button>
        </form>
      ) : chat.status === 'closed' ? (
        <div className={styles.closed}>انتهت هذه المحادثة. <button type="button" className={styles.action} onClick={chat.startNew}>بدء محادثة جديدة</button></div>
      ) : (
        <form className={styles.form} onSubmit={onMessageSubmit}>
          <div className={styles.compose}>
            <textarea className={`${styles.input} ${styles.textarea}`} aria-label="اكتب رسالتك" value={message} maxLength={4000} onChange={(event) => setMessage(event.target.value)} placeholder="اكتب رسالتك هنا" />
            <button className={styles.action} disabled={chat.loading || !message.trim()}>إرسال</button>
          </div>
        </form>
      )}
    </section>
  );

  if (mode === 'page') return panel;
  return <div className={styles.widget}>
    {isOpen && panel}
    <button className={styles.trigger} type="button" aria-expanded={isOpen} onClick={() => setIsOpen((open) => !open)} aria-label={isOpen ? 'إغلاق محادثة الدعم' : 'فتح محادثة الدعم'}>
      {isOpen ? '×' : 'دعم'}
    </button>
  </div>;
}
