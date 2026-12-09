'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthClient } from '@/lib/auth/client';

type Mode = 'signup' | 'signin';
type ApiResponse = { ok?: boolean; error?: string };

export function CustomerAuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'details' | 'code'>('details');
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const title = mode === 'signup' ? 'إنشاء حساب' : 'تسجيل الدخول';

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  async function callApi(path: string, payload: Record<string, string>): Promise<ApiResponse> {
    const response = await fetch(path, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload),
    });
    return response.json() as Promise<ApiResponse>;
  }

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(''); setBusy(true);
    try {
      const result = await callApi('/api/auth/otp/send', { email, phone, purpose: mode });
      if (!result.ok) { setMessage(result.error ?? 'تعذر إرسال الرمز.'); return; }
      setStep('code'); setSeconds(60); setMessage('أرسلنا رمز التحقق إلى بريدك الإلكتروني.');
    } catch { setMessage('تعذر الاتصال الآن. حاول مرة أخرى.'); }
    finally { setBusy(false); }
  }

  async function verifyAndContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(''); setBusy(true);
    try {
      const verification = await callApi('/api/auth/otp/verify', { email, phone, purpose: mode, code });
      if (!verification.ok) { setMessage(verification.error ?? 'تعذر التحقق من الرمز.'); return; }
      const auth = getAuthClient();
      const result = mode === 'signup'
        ? await auth.signUp.email({ email, password, name: name.trim() })
        : await auth.signIn.email({ email, password });
      if (result.error) { setMessage('تعذر إكمال الدخول. تحقق من بياناتك وحاول مرة أخرى.'); return; }
      if (mode === 'signup') {
        const savePhone = () => fetch('/api/auth/profile/phone', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ phone }),
        });
        let phoneSaved = false;
        let shouldRetry = false;
        try {
          const response = await savePhone();
          phoneSaved = response.ok;
          shouldRetry = [401, 429, 503].includes(response.status);
        } catch {
          shouldRetry = true;
        }
        if (!phoneSaved && shouldRetry) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          try {
            phoneSaved = (await savePhone()).ok;
          } catch {
            phoneSaved = false;
          }
        }
        if (!phoneSaved) {
          console.error('Unable to save customer phone profile.');
          setMessage('تم إنشاء حسابك، لكن لم نتمكن من حفظ رقم الهاتف. يمكنك إضافته لاحقاً.');
          await new Promise((resolve) => setTimeout(resolve, 3000));
        }
      }
      router.replace('/'); router.refresh();
    } catch { setMessage('تعذر إكمال العملية الآن. حاول مرة أخرى.'); }
    finally { setBusy(false); }
  }

  async function resendCode() {
    setMessage(''); setBusy(true);
    try {
      const result = await callApi('/api/auth/otp/send', { email, phone, purpose: mode });
      if (!result.ok) { setMessage(result.error ?? 'تعذر إرسال الرمز.'); return; }
      setSeconds(60); setCode(''); setMessage('أرسلنا رمزاً جديداً إلى بريدك الإلكتروني.');
    } catch { setMessage('تعذر الاتصال الآن. حاول مرة أخرى.'); }
    finally { setBusy(false); }
  }

  return <main className="auth-page" dir="rtl">
    <section className="auth-card" aria-labelledby="auth-heading">
      <a className="auth-home" href="/">بوكس ستور</a>
      <h1 id="auth-heading">{step === 'code' ? 'تحقق من بريدك' : title}</h1>
      <p className="auth-description">{step === 'code' ? `أدخل الرمز المكوّن من 6 أرقام المرسل إلى ${email}.` : 'أدخل بياناتك للمتابعة بأمان.'}</p>
      {step === 'details' ? <form className="auth-form" onSubmit={requestCode}>
        {mode === 'signup' && <label>الاسم<input autoComplete="name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label>}
        <label>رقم الهاتف<input autoComplete="tel" inputMode="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
        <label>البريد الإلكتروني<input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>كلمة المرور (8 أحرف على الأقل)<input autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} maxLength={128} type="password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        <button className="auth-button" disabled={busy}>{busy ? 'جارٍ الإرسال…' : 'إرسال رمز التحقق'}</button>
      </form> : <form className="auth-form" onSubmit={verifyAndContinue}>
        <label>رمز التحقق<input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} /></label>
        <button className="auth-button" disabled={busy}>{busy ? 'جارٍ التحقق…' : 'تحقق وتابع'}</button>
        <button className="auth-resend" type="button" disabled={busy || seconds > 0} onClick={resendCode}>
          {seconds > 0 ? `إعادة الإرسال بعد ${seconds} ثانية` : 'إعادة إرسال الرمز'}
        </button>
      </form>}
      {message && <p className="auth-message" role="status">{message}</p>}
      <p className="auth-switch">{mode === 'signup' ? 'لديك حساب؟' : 'ليس لديك حساب؟'} <a href={mode === 'signup' ? '/auth/sign-in' : '/auth/sign-up'}>{mode === 'signup' ? 'تسجيل الدخول' : 'إنشاء حساب'}</a></p>
    </section>
    <style jsx>{`
      .auth-page { min-height: 100svh; display: grid; place-items: center; padding: 28px 18px; background: #050507; color: #F5F5F7; font-family: 'IBM Plex Sans Arabic', sans-serif; }
      .auth-card { width: min(100%, 480px); padding: clamp(24px, 6vw, 42px); border-radius: 20px; background: #121216; box-shadow: 0 12px 36px #0008; }
      .auth-home { display: inline-block; margin-bottom: 26px; color: #9A9AA3; font-size: 14px; }
      h1 { margin: 0; font: 800 clamp(30px, 6vw, 42px)/1.3 Alexandria, sans-serif; letter-spacing: -.04em; }
      .auth-description { margin: 12px 0 28px; color: #9A9AA3; line-height: 1.8; }
      .auth-form { display: grid; gap: 16px; }
      label { display: grid; gap: 8px; color: #F5F5F7; font-size: 14px; }
      input { width: 100%; min-height: 50px; padding: 10px 14px; border: 1px solid rgba(245,245,247,.18); border-radius: 14px; outline: none; background: #050507; color: #F5F5F7; font: inherit; }
      input:focus { border-color: rgba(245,245,247,.65); }
      .auth-button { min-height: 50px; margin-top: 4px; border: 0; border-radius: 14px; background: #F5F5F7; color: #050507; font: 700 15px 'IBM Plex Sans Arabic', sans-serif; cursor: pointer; }
      .auth-button:disabled, .auth-resend:disabled { cursor: wait; opacity: .6; }
      .auth-resend { min-height: 46px; border: 1px solid rgba(245,245,247,.2); border-radius: 14px; background: transparent; color: #F5F5F7; font: 500 14px 'IBM Plex Sans Arabic', sans-serif; cursor: pointer; }
      .auth-message { margin: 18px 0 0; color: #F5F5F7; line-height: 1.7; }
      .auth-switch { margin: 26px 0 0; color: #9A9AA3; text-align: center; }
      .auth-switch a { color: #F5F5F7; text-decoration: underline; text-underline-offset: 4px; }
      @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
    `}</style>
  </main>;
}
