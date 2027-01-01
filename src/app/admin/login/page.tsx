import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ShieldAlert } from 'lucide-react'
import { getAdminAuthState, sanitizeAdminNextPath } from '@/lib/auth/admin'
import { LoginForm } from '@/app/auth/login/LoginForm'
import AuthShell from '@/components/admin/AuthShell'

interface AdminLoginPageProps {
  searchParams: Promise<{
    error?: string
    next?: string
  }>
}

function mapError(error?: string) {
  switch (error) {
    case 'session_expired':
      return 'الجلسة انتهت، سجّل دخولك تاني'
    case 'invalid_credentials':
      return 'بيانات الدخول غير صحيحة'
    case 'not_admin':
      return 'الحساب ده مش عليه صلاحية دخول لوحة الإدارة'
    default:
      return null
  }
}

export default async function AdminLoginPage({ searchParams }: AdminLoginPageProps) {
  const params = await searchParams
  const nextPath = sanitizeAdminNextPath(params.next)
  const authState = await getAdminAuthState()

  if (authState.isAdmin) {
    redirect(nextPath)
  }

  if (authState.user) {
    redirect('/auth/forbidden')
  }

  const topError = mapError(params.error)

  return (
    <AuthShell
      title="لوحة المالك"
      subtitle="دخول آمن لإدارة متجرك: المنتجات والطلبات والصيانة وخدمة العملاء من مكان واحد."
      footer={
        <Link href="/" className="inline-flex min-h-11 items-center px-3 font-bold text-slate-300 transition hover:text-white">
          رجوع للمتجر
        </Link>
      }
    >
      {topError ? (
        <div
          role="alert"
          className="mb-5 flex items-center gap-2.5 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3.5 text-sm font-bold text-rose-200"
        >
          <ShieldAlert size={18} className="shrink-0" />
          {topError}
        </div>
      ) : null}
      <LoginForm nextPath={nextPath} />
    </AuthShell>
  )
}
