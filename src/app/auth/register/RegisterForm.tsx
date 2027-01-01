'use client'

import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Store, Phone, MapPin, Link, Mail, Lock, KeyRound, ShieldAlert, CheckCircle2 } from 'lucide-react'

function SubmitButton({ pending }: { pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="adm-btn-primary mt-7"
    >
      {pending ? (
        <>
          <span className="adm-spinner" aria-hidden />
          <span>جاري تهيئة متجرك الجديد...</span>
        </>
      ) : (
        'إنشاء حساب المالك وتفعيل اللوحة'
      )}
    </button>
  )
}

export function RegisterForm() {
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // حقول الإدخال
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [shopName, setShopName] = useState('')
  const [shopSlug, setShopSlug] = useState('')
  const [shopPhone, setShopPhone] = useState('')
  const [shopAddress, setShopAddress] = useState('')
  const [bootstrapCode, setBootstrapCode] = useState('')

  // فحص وتنسيق الـ slug فورياً أثناء الكتابة
  function handleSlugChange(val: string) {
    // استبدال المسافات بالشرطة وحذف الأحرف غير الإنجليزية الخاصة
    const cleaned = val
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
    setShopSlug(cleaned)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    setSuccess(null)

    if (!email || !password || !shopName || !shopSlug || !shopPhone || !shopAddress) {
      setError('يرجى ملء جميع الحقول المطلوبة لتسجيل المتجر')
      setPending(false)
      return
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          shopName,
          shopSlug,
          shopPhone,
          shopAddress,
          shopLogo: '/assets/boox-logo.jpg', // الشعار الافتراضي
          bootstrapCode,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'حدث خطأ غير متوقع أثناء تسجيل المتجر')
      }

      setSuccess('تم إنشاء متجرك الجديد وتهيئة النظام بنجاح! جاري تحويلك للوحة التحكم...')
      
      // توجيه تلقائي بعد ثانيتين إلى صفحة تسجيل الدخول لكي يدخل حسابه الجديد
      setTimeout(() => {
        window.location.assign('/admin/login')
      }, 2000)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'فشل الاتصال بالخادم')
      setPending(false)
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="text-right"
    >

      {error && (
        <div role="alert" className="mb-5 flex items-center gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3.5 text-sm font-bold text-rose-200">
          <ShieldAlert size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="mb-5 flex items-center gap-2.5 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3.5 text-sm font-bold text-emerald-200">
          <CheckCircle2 size={18} className="shrink-0" />
          {success}
        </div>
      )}

      {/* حقول المتجر */}
      <h2 className="text-base font-black text-white">بيانات المتجر</h2>
      <div className="mt-4 space-y-5">
        <div>
          <label htmlFor="shop-name" className="block text-sm font-bold text-white mb-2">اسم المحل / العلامة التجارية</label>
          <div className="relative">
            <input
              id="shop-name"
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="adm-input"
              placeholder="مثال: Boox Store"
            />
            <Store size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-300/80" />
          </div>
        </div>

        <div>
          <label htmlFor="shop-slug" className="block text-sm font-bold text-white mb-1">رابط المحل الفريد (Slug)</label>
          <p className="text-xs leading-6 text-slate-400 mb-2">الاسم بالإنجليزية الذي سيظهر في روابط فواتيرك، مثال: boox-store</p>
          <div className="relative">
            <input
              id="shop-slug"
              type="text"
              required
              dir="ltr"
              value={shopSlug}
              onChange={(e) => handleSlugChange(e.target.value)}
              className="adm-input"
              placeholder="boox-store"
            />
            <Link size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-300/80" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
          <div>
            <label htmlFor="shop-phone" className="block text-sm font-bold text-white mb-2">رقم الواتساب للمحل</label>
            <div className="relative">
              <input
              id="shop-phone"
                type="tel"
                required
                value={shopPhone}
                onChange={(e) => setShopPhone(e.target.value)}
                className="adm-input"
                placeholder="201012345678"
              />
              <Phone size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-300/80" />
            </div>
          </div>
          <div>
            <label htmlFor="shop-address" className="block text-sm font-bold text-white mb-2">عنوان المحل بالتفصيل</label>
            <div className="relative">
              <input
              id="shop-address"
                type="text"
                required
                value={shopAddress}
                onChange={(e) => setShopAddress(e.target.value)}
                className="adm-input"
                placeholder="عنوان المحل"
              />
              <MapPin size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-300/80" />
            </div>
          </div>
        </div>

      </div>

      <div className="my-7 h-px bg-gradient-to-l from-transparent via-violet-400/40 to-transparent"></div>

      {/* حقول حساب الإدارة */}
      <h3 className="text-base font-black text-white mb-1">بيانات حساب المالك</h3>
      <p className="text-xs leading-6 text-slate-400 mb-4">هذه البيانات التي ستستخدمها لتسجيل الدخول إلى لوحة التحكم الخاصة بمحلك.</p>

      <div className="space-y-5">
        <div>
          <label htmlFor="owner-email" className="block text-sm font-bold text-white mb-2">البريد الإلكتروني للمالك</label>
          <div className="relative">
            <input
              id="owner-email"
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="adm-input"
              placeholder="owner@booxstore.dev"
            />
            <Mail size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-300/80" />
          </div>
        </div>

        <div>
          <label htmlFor="owner-password" className="block text-sm font-bold text-white mb-2">كلمة المرور</label>
          <div className="relative">
            <input
              id="owner-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="adm-input pl-14"
              placeholder="اكتب كلمة مرور قوية"
            />
            <Lock size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-300/80" />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-xl text-slate-400 transition hover:bg-white/5 hover:text-white"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="bootstrap-code" className="block text-sm font-bold text-white mb-2">رمز إنشاء المالك</label>
          <div className="relative">
            <KeyRound size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-violet-300/80" />
            <input
              id="bootstrap-code"
            type="password"
            required
            dir="ltr"
            value={bootstrapCode}
            onChange={(e) => setBootstrapCode(e.target.value)}
            className="adm-input"
            placeholder="رمز إقلاع المالك"
            />
          </div>
        </div>
      </div>

      <SubmitButton pending={pending} />
    </form>
  )
}

