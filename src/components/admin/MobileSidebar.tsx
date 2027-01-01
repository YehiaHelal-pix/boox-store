'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { X, LayoutDashboard, Package, Shapes, SlidersHorizontal, PanelsTopLeft, MessageSquareText, WalletCards, TicketPercent, Settings2, LogOut } from 'lucide-react'

const items = [
  { href: '/admin', label: 'نظرة عامة', icon: LayoutDashboard },
  { href: '/admin/products', label: 'المنتجات', icon: Package },
  { href: '/admin/categories', label: 'التصنيفات', icon: Shapes },
  { href: '/admin/filters', label: 'الفلاتر والمواصفات', icon: SlidersHorizontal },
  { href: '/admin/homepage', label: 'محتوى الواجهة', icon: PanelsTopLeft },
  { href: '/admin/leads', label: 'الطلبات والاستفسارات', icon: MessageSquareText },
  { href: '/admin/accounts', label: 'الحسابات والفواتير', icon: WalletCards },
  { href: '/admin/coupons', label: 'الكوبونات والعروض', icon: TicketPercent },
]

export default function MobileSidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const pathname = usePathname()
  return (
    <AnimatePresence>
      {isOpen && <>
        <motion.button type="button" aria-label="إغلاق القائمة" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm lg:hidden" />
        <motion.aside role="dialog" aria-modal="true" aria-label="قائمة الإدارة" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 28, stiffness: 260 }} className="fixed inset-y-0 right-0 z-[61] flex w-[min(88vw,360px)] flex-col border-l border-white/10 bg-[#090d15] p-5 shadow-2xl lg:hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-5">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-300 to-blue-600 font-black text-slate-950">B</span><div><p className="text-sm font-black">BOOX STORE</p><p className="mt-1 text-[9px] font-bold tracking-[.18em] text-cyan-300">CONTROL CENTER</p></div></div>
            <button type="button" onClick={onClose} aria-label="إغلاق" className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-slate-400 hover:text-white"><X size={18} /></button>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto py-5">
            {items.map(item => { const Icon = item.icon; const active = item.href === '/admin' ? pathname === '/admin' : pathname === item.href || pathname.startsWith(item.href + '/'); return <Link key={item.href} href={item.href} onClick={onClose} aria-current={active ? 'page' : undefined} className={`flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition ${active ? 'border border-cyan-300/15 bg-cyan-300/[0.09] text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'}`}><Icon size={18} className={active ? 'text-cyan-300' : 'text-slate-500'} />{item.label}</Link> })}
          </nav>
          <div className="space-y-1 border-t border-white/[0.07] pt-4">
            <Link href="/admin/dashboard?tab=settings" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-slate-400 hover:bg-white/[0.04] hover:text-white"><Settings2 size={17} /> إعدادات المتجر</Link>
            <button type="button" onClick={() => window.location.assign('/auth/logout')} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-rose-300 hover:bg-rose-400/10"><LogOut size={17} /> تسجيل الخروج</button>
          </div>
        </motion.aside>
      </>}
    </AnimatePresence>
  )
}
