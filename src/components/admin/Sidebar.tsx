'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Package, Shapes, SlidersHorizontal, PanelsTopLeft,
  MessageSquareText, WalletCards, TicketPercent, Settings2, LogOut,
  ChevronLeft, ShieldCheck, Sparkles
} from 'lucide-react'

const groups = [
  { title: 'إدارة المتجر', items: [
    { href: '/admin', label: 'نظرة عامة', icon: LayoutDashboard },
    { href: '/admin/products', label: 'المنتجات', icon: Package },
    { href: '/admin/categories', label: 'التصنيفات', icon: Shapes },
    { href: '/admin/filters', label: 'الفلاتر والمواصفات', icon: SlidersHorizontal },
    { href: '/admin/homepage', label: 'محتوى الواجهة', icon: PanelsTopLeft },
  ]},
  { title: 'المبيعات والعملاء', items: [
    { href: '/admin/leads', label: 'الطلبات والاستفسارات', icon: MessageSquareText },
    { href: '/admin/accounts', label: 'الحسابات والفواتير', icon: WalletCards },
    { href: '/admin/coupons', label: 'الكوبونات والعروض', icon: TicketPercent },
  ]},
]

export default function Sidebar() {
  const pathname = usePathname()
  return (
    <aside className="fixed inset-y-0 right-0 z-40 hidden w-[17.5rem] flex-col border-l border-white/[0.07] bg-[#090d15]/90 px-4 py-5 backdrop-blur-2xl lg:flex">
      <Link href="/admin" className="group flex items-center gap-3 rounded-2xl px-3 py-3 transition hover:bg-white/[0.035]">
        <span className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-[15px] border border-cyan-300/20 bg-gradient-to-br from-cyan-300 via-sky-400 to-blue-600 text-xl font-black text-slate-950 shadow-[0_8px_28px_rgba(34,211,238,.15)]">
          B<span className="absolute -bottom-2 -left-2 h-6 w-6 rounded-full bg-white/40 blur-md" />
        </span>
        <span className="min-w-0">
          <span className="block text-[15px] font-black tracking-tight text-white">BOOX STORE</span>
          <span className="mt-1 flex items-center gap-1.5 text-[10px] font-bold tracking-[.18em] text-cyan-300/75"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.8)]" /> CONTROL CENTER</span>
        </span>
      </Link>

      <div className="mx-2 my-5 h-px bg-gradient-to-l from-transparent via-white/10 to-transparent" />
      <nav aria-label="التنقل الرئيسي" className="min-h-0 flex-1 space-y-7 overflow-y-auto px-1 pb-4">
        {groups.map(group => (
          <section key={group.title}>
            <p className="mb-2.5 px-3 text-[10px] font-extrabold tracking-[.13em] text-slate-600">{group.title}</p>
            <div className="space-y-1">
              {group.items.map(item => {
                const active = item.href === '/admin' ? pathname === '/admin' : pathname === item.href || pathname.startsWith(item.href + '/')
                const Icon = item.icon
                return (
                  <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}
                    className={`group relative flex min-h-11 items-center gap-3 overflow-hidden rounded-xl px-3.5 text-[13px] font-semibold transition-all duration-200 ${active ? 'text-white' : 'text-slate-500 hover:bg-white/[0.035] hover:text-slate-200'}`}>
                    {active && <motion.span layoutId="boox-admin-active" className="absolute inset-0 rounded-xl border border-cyan-300/15 bg-gradient-to-l from-cyan-400/[0.12] via-cyan-400/[0.055] to-transparent" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                    <Icon size={17} strokeWidth={active ? 2.2 : 1.8} className={`relative z-10 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-600 transition group-hover:text-cyan-300'}`} />
                    <span className="relative z-10 flex-1">{item.label}</span>
                    {active && <ChevronLeft size={14} className="relative z-10 text-cyan-300/70" />}
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </nav>

      <div className="rounded-2xl border border-cyan-300/10 bg-gradient-to-br from-cyan-300/[0.075] to-blue-500/[0.025] p-3.5">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-200"><ShieldCheck size={15} className="text-emerald-300" /> مساحة إدارة محمية</div>
        <p className="mt-1.5 text-[10px] leading-5 text-slate-500">تأكد من مراجعة العمليات الحساسة قبل اعتمادها.</p>
      </div>
      <div className="mt-3 flex gap-1">
        <Link href="/admin/dashboard?tab=settings" className="flex flex-1 items-center gap-2 rounded-xl px-3 py-3 text-xs font-bold text-slate-500 transition hover:bg-white/[0.04] hover:text-white"><Settings2 size={16} /> الإعدادات</Link>
        <button type="button" onClick={() => window.location.assign('/auth/logout')} aria-label="تسجيل الخروج" className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition hover:bg-rose-400/10 hover:text-rose-300"><LogOut size={16} /></button>
      </div>
    </aside>
  )
}
