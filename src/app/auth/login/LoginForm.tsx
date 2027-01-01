'use client'

import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Lock, Mail, ShieldAlert } from 'lucide-react'
import { authClient } from '@/lib/auth/client'

function SubmitButton({ pending }: { pending: boolean }) {
  return (
    <button type="submit" disabled={pending} className="adm-btn-primary mt-7">
      {pending ? (
        <>
          <span className="adm-spinner" aria-hidden />
          جارٍ تسجيل الدخول...
        </>
      ) : (
        'دخول لوحة الإدارة'
      )}
    </button>
  )
}

function VisibilityButton({
  shown,
  onToggle,
  label,
}: {
  shown: boolean
  onToggle: () => void
  label: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onToggle}
      className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-xl text-slate-400 transition hover:bg-white/5 hover:text-white"
    >
      {shown ? <EyeOff size={19} /> : <Eye size={19} />}
    </button>
  )
}

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)

    try {
      const normalizedEmail = email.trim().toLowerCase()

      if (!normalizedEmail || !password) {
        setError('اكتب الإيميل وكلمة المرور')
        return
      }

      const { data, error: authError } = await authClient.signIn.email({
        email: normalizedEmail,
        password,
      })

      if (authError || !data?.user) {
        setError('بيانات الدخول غير صحيحة')
        return
      }

      const adminStateResponse = await fetch('/api/admin/session', {
        cache: 'no-store',
        credentials: 'same-origin',
      })

      if (!adminStateResponse.ok) {
        await authClient.signOut()
        setError(adminStateResponse.status === 403 ? 'الحساب ده مش عليه صلاحية دخول لوحة الإدارة' : 'تعذر التحقق من صلاحيات الأدمن')
        return
      }

      window.location.assign(nextPath)
    } catch {
      setError('حصل خطأ غير متوقع أثناء تسجيل الدخول')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)}>
      {error ? (
        <div
          role="alert"
          className="mb-5 flex items-center gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3.5 text-sm font-bold text-rose-200"
        >
          <ShieldAlert size={18} className="shrink-0" />
          {error}
        </div>
      ) : null}

      <label className="block text-sm font-bold text-white">
        إيميل المالك
        <span className="relative mt-2 block">
          <Mail size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-300/80" />
          <input
            type="email"
            name="email"
            dir="ltr"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="adm-input text-left"
            placeholder="owner@booxstore.dev"
          />
        </span>
      </label>

      <label className="mt-5 block text-sm font-bold text-white">
        كلمة المرور
        <span className="relative mt-2 block">
          <Lock size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-300/80" />
          <input
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="adm-input pl-14"
            placeholder="اكتب كلمة المرور"
          />
          <VisibilityButton
            shown={showPassword}
            onToggle={() => setShowPassword((value) => !value)}
            label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
          />
        </span>
      </label>

      <SubmitButton pending={pending} />

      <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs leading-6 text-slate-400">
        <Lock size={13} className="shrink-0" />
        الدخول للمالك فقط، والجلسة محمية ومشفرة.
      </p>
    </form>
  )
}
