'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import {
  ArrowUpLeft, ArrowUpRight, Boxes, CheckCircle2, CircleAlert, Clock3,
  LayoutDashboard, Package, Plus, RefreshCw, Shapes, ShoppingBag,
  TicketPercent, WalletCards, MessageSquareText, PanelsTopLeft, Activity
} from 'lucide-react'

type Stats = {
  active_products: number
  total_products: number
  pending_orders: number
  total_orders: number
  completed_orders: number
}

const initialStats: Stats = { active_products: 0, total_products: 0, pending_orders: 0, total_orders: 0, completed_orders: 0 }

function formatNumber(value: number) {
  return new Intl.NumberFormat('ar-EG').format(value)
}

function MetricCard({ label, value, note, icon: Icon, tone }: {
  label: string; value: number; note: string; icon: typeof Package; tone: 'cyan' | 'violet' | 'amber' | 'emerald'
}) {
  const tones = {
    cyan: 'border-cyan-300/15 bg-cyan-300/[0.07] text-cyan-200',
    violet: 'border-violet-300/15 bg-violet-300/[0.07] text-violet-200',
    amber: 'border-amber-300/15 bg-amber-300/[0.07] text-amber-200',
    emerald: 'border-emerald-300/15 bg-emerald-300/[0.07] text-emerald-200',
  }
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-white/[0.075] bg-[#0d131e]/85 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-white/[0.13] hover:bg-[#101927]">
      <div className="absolute -left-10 -top-12 h-28 w-28 rounded-full bg-white/[0.025] blur-2xl transition group-hover:bg-white/[0.045]" />
      <div className="relative flex items-start justify-between gap-3">
        <div className={`grid h-11 w-11 place-items-center rounded-[14px] border ${tones[tone]}`}><Icon size={19} strokeWidth={1.9} /></div>
        <span className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-2 py-1 text-[10px] font-semibold text-slate-500">مؤشر مباشر</span>
      </div>
      <p className="relative mt-5 text-xs font-semibold text-slate-500">{label}</p>
      <div className="relative mt-1 flex items-end justify-between gap-2">
        <strong className="text-[2rem] font-black leading-none tracking-tight text-white tabular-nums">{formatNumber(value)}</strong>
        <span className="mb-1 text-[10px] text-slate-600">{note}</span>
      </div>
    </article>
  )
}

const actions = [
  { href: '/admin/products/new', label: 'إضافة منتج', description: 'أضف منتجًا جديدًا إلى الكتالوج', icon: Plus, accent: 'text-cyan-200 bg-cyan-300/10 border-cyan-300/15' },
  { href: '/admin/products', label: 'إدارة المنتجات', description: 'راجع المخزون والظهور والأسعار', icon: Package, accent: 'text-blue-200 bg-blue-300/10 border-blue-300/15' },
  { href: '/admin/leads', label: 'متابعة العملاء', description: 'افتح الطلبات والاستفسارات الواردة', icon: MessageSquareText, accent: 'text-violet-200 bg-violet-300/10 border-violet-300/15' },
  { href: '/admin/coupons', label: 'العروض والكوبونات', description: 'تحكم في أكواد الخصم وشروطها', icon: TicketPercent, accent: 'text-amber-200 bg-amber-300/10 border-amber-300/15' },
]

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>(initialStats)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStats = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/dashboard/stats', { cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'تعذر تحميل مؤشرات المتجر.')
      setStats({
        active_products: Number(data.active_products ?? 0),
        total_products: Number(data.total_products ?? 0),
        pending_orders: Number(data.pending_orders ?? 0),
        total_orders: Number(data.total_orders ?? 0),
        completed_orders: Number(data.completed_orders ?? 0),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحميل البيانات.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadStats() }, [loadStats])

  const activeRatio = stats.total_products > 0 ? Math.min(100, Math.round(stats.active_products / stats.total_products * 100)) : 0
  const completionRatio = stats.total_orders > 0 ? Math.min(100, Math.round(stats.completed_orders / stats.total_orders * 100)) : 0

  return (
    <div className="space-y-7">
      <section className="relative isolate overflow-hidden rounded-[26px] border border-white/[0.085] bg-gradient-to-br from-[#111d2b] via-[#0d1521] to-[#0b111b] p-6 sm:p-8 lg:p-9">
        <div aria-hidden="true" className="absolute -left-16 -top-24 -z-10 h-80 w-80 rounded-full bg-cyan-400/[0.11] blur-[90px]" />
        <div aria-hidden="true" className="absolute bottom-[-9rem] right-[35%] -z-10 h-72 w-72 rounded-full bg-blue-500/[0.09] blur-[85px]" />
        <div className="flex flex-col gap-7 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-300/[0.07] px-3 py-1.5 text-[10px] font-bold tracking-wide text-cyan-200"><Activity size={13} /> مركز العمليات · BOOX STORE</div>
            <h2 className="text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl lg:text-[2.15rem]">إدارة متجرك، <span className="text-cyan-200">بوضوح وتحكم.</span></h2>
            <p className="mt-3 max-w-xl text-xs leading-7 text-slate-400 sm:text-sm">ملخص تشغيلي سريع لأهم مؤشرات المتجر، مع وصول مباشر إلى المهام اليومية. الأرقام هنا تُحمّل من واجهة الإدارة الفعلية.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/" target="_blank" className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-4 text-xs font-bold text-slate-300 transition hover:border-white/20 hover:bg-white/[0.07]"><ArrowUpLeft size={15} /> معاينة المتجر</Link>
            <button type="button" onClick={() => void loadStats()} disabled={loading} className="inline-flex h-11 items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300 px-4 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-wait disabled:opacity-60"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> تحديث المؤشرات</button>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/[0.07] pt-5 text-[10px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> لوحة الإدارة متاحة</span>
          <span>المصدر: بيانات المتجر</span>
          <span>يتم التحديث عند الطلب</span>
        </div>
      </section>

      {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-300/15 bg-rose-300/[0.06] px-4 py-3 text-xs text-rose-200"><span className="flex items-center gap-2"><CircleAlert size={16} />{error}</span><button type="button" onClick={() => void loadStats()} className="font-bold underline underline-offset-4">إعادة المحاولة</button></div>}

      <section aria-label="مؤشرات المتجر">
        <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[.15em] text-slate-600">STORE PERFORMANCE</p><h3 className="mt-1 text-base font-extrabold text-white">المؤشرات الرئيسية</h3></div><span className="text-[10px] text-slate-600">القيم من الخادم</span></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="إجمالي المنتجات" value={stats.total_products} note="منتج مسجل" icon={Package} tone="cyan" />
          <MetricCard label="المنتجات النشطة" value={stats.active_products} note="متاح للعرض" icon={Boxes} tone="violet" />
          <MetricCard label="إجمالي الطلبات" value={stats.total_orders} note="طلب مسجل" icon={ShoppingBag} tone="amber" />
          <MetricCard label="طلبات قيد المتابعة" value={stats.pending_orders} note="تحتاج مراجعة" icon={Clock3} tone="emerald" />
        </div>
        {loading && <p className="mt-3 text-[10px] text-slate-600">جارٍ مزامنة المؤشرات...</p>}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.05fr_.95fr]">
        <div className="rounded-2xl border border-white/[0.075] bg-[#0d131e]/80 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[.14em] text-slate-600">QUICK ACCESS</p><h3 className="mt-1 text-base font-extrabold text-white">اختصارات العمل</h3></div><LayoutDashboard size={18} className="text-slate-600" /></div>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {actions.map(action => { const Icon = action.icon; return <Link key={action.href} href={action.href} className="group flex min-h-[76px] items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.018] p-3.5 transition hover:border-white/[0.13] hover:bg-white/[0.04]"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${action.accent}`}><Icon size={17} /></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-200 group-hover:text-white">{action.label}</span><span className="mt-1 block text-[10px] leading-5 text-slate-600">{action.description}</span></span><ArrowUpRight size={14} className="shrink-0 text-slate-700 transition group-hover:-translate-x-0.5 group-hover:text-cyan-200" /></Link> })}
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.075] bg-[#0d131e]/80 p-5 sm:p-6">
          <div className="flex items-center justify-between"><div><p className="text-[10px] font-bold tracking-[.14em] text-slate-600">OPERATIONAL SNAPSHOT</p><h3 className="mt-1 text-base font-extrabold text-white">ملخص التشغيل</h3></div><CheckCircle2 size={18} className="text-emerald-300/70" /></div>
          <div className="mt-6 space-y-6">
            <div><div className="mb-2 flex items-center justify-between text-xs"><span className="font-semibold text-slate-400">نسبة المنتجات النشطة</span><strong className="text-white tabular-nums">{formatNumber(activeRatio)}%</strong></div><div className="h-2 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-gradient-to-l from-cyan-300 to-blue-500 transition-all duration-700" style={{ width: `${activeRatio}%` }} /></div><p className="mt-2 text-[10px] text-slate-600">{formatNumber(stats.active_products)} من {formatNumber(stats.total_products)} منتج</p></div>
            <div><div className="mb-2 flex items-center justify-between text-xs"><span className="font-semibold text-slate-400">الطلبات المكتملة</span><strong className="text-white tabular-nums">{formatNumber(completionRatio)}%</strong></div><div className="h-2 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-gradient-to-l from-emerald-300 to-teal-500 transition-all duration-700" style={{ width: `${completionRatio}%` }} /></div><p className="mt-2 text-[10px] text-slate-600">{formatNumber(stats.completed_orders)} من {formatNumber(stats.total_orders)} طلب</p></div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-4">
            <Link href="/admin/categories" className="flex items-center gap-2 rounded-lg px-2 py-2 text-[11px] font-semibold text-slate-500 transition hover:bg-white/[0.035] hover:text-slate-200"><Shapes size={14} /> التصنيفات</Link>
            <Link href="/admin/homepage" className="flex items-center gap-2 rounded-lg px-2 py-2 text-[11px] font-semibold text-slate-500 transition hover:bg-white/[0.035] hover:text-slate-200"><PanelsTopLeft size={14} /> محتوى الواجهة</Link>
            <Link href="/admin/accounts" className="flex items-center gap-2 rounded-lg px-2 py-2 text-[11px] font-semibold text-slate-500 transition hover:bg-white/[0.035] hover:text-slate-200"><WalletCards size={14} /> الحسابات</Link>
            <Link href="/admin/leads" className="flex items-center gap-2 rounded-lg px-2 py-2 text-[11px] font-semibold text-slate-500 transition hover:bg-white/[0.035] hover:text-slate-200"><MessageSquareText size={14} /> العملاء</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
