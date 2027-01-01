'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { 
  IoGridOutline, 
  IoCubeOutline, 
  IoLayersOutline, 
  IoFilterOutline, 
  IoHomeOutline, 
  IoChatbubblesOutline,
  IoLogOutOutline,
  IoSettingsOutline,
  IoWalletOutline
} from 'react-icons/io5'
import { motion } from 'framer-motion'

const navItems = [
  { href: '/admin', label: 'لوحة التحكم', icon: IoGridOutline },
  { href: '/admin/products', label: 'المنتجات', icon: IoCubeOutline },
  { href: '/admin/categories', label: 'التصنيفات', icon: IoLayersOutline },
  { href: '/admin/filters', label: 'الفلاتر', icon: IoFilterOutline },
  { href: '/admin/homepage', label: 'الصفحة الرئيسية', icon: IoHomeOutline },
  { href: '/admin/leads', label: 'الطلبات والاستفسارات', icon: IoChatbubblesOutline },
  { href: '/admin/support', label: 'رسائل خدمة العملاء', icon: IoChatbubblesOutline },
  { href: '/admin/dashboard', label: 'الطلبات والصيانة', icon: IoGridOutline },
  { href: '/admin/accounts', label: 'حساباتي', icon: IoWalletOutline },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-72 hidden lg:flex flex-col h-screen sticky top-0 border-l border-white/5 bg-[#06090f]/50 backdrop-blur-xl z-50">
      <div className="p-8 border-b border-white/5">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/assets/boox-store-logo-neon.png" alt="Boox Store" width={76} height={51} className="h-auto w-[76px] drop-shadow-[0_0_14px_rgba(139,92,246,0.55)]" />
          <div>
            <h1 className="text-white font-black text-lg leading-none" style={{ fontFamily: 'var(--font-headline), sans-serif' }}>لوحة المالك</h1>
            <p className="text-cyan-300 text-[10px] font-bold uppercase tracking-[0.3em] mt-1.5">Boox Store</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 p-6 space-y-2 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
          return (
            <Link key={item.href} href={item.href}>
              <div className={`adm-nav-item relative flex min-h-[54px] items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-300 group ${
                isActive ? 'text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}>
                {isActive && (
                  <motion.div 
                    layoutId="active-nav"
                    className="absolute inset-0 rounded-2xl border border-violet-400/35 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(14,165,233,0.16))] shadow-[0_10px_30px_rgba(99,102,241,0.25)]"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <item.icon className={`text-xl relative z-10 transition-colors ${isActive ? 'text-cyan-300' : 'group-hover:text-violet-300'}`} />
                <span className="font-bold text-sm relative z-10">{item.label}</span>
                {isActive && (
                   <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute right-4 w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.9)]"
                   />
                )}
              </div>
            </Link>
          )
        })}
      </nav>

      <div className="p-6 border-t border-white/5 space-y-2">
        <Link href="/admin/settings">
           <div className="adm-nav-item flex min-h-[54px] items-center gap-3 px-4 py-3.5 rounded-2xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors group">
              <IoSettingsOutline className="text-xl group-hover:text-violet-300" />
              <span className="font-bold text-sm">الإعدادات</span>
           </div>
        </Link>
        <button 
          onClick={() => window.location.assign('/auth/logout')}
          className="adm-nav-item flex min-h-[54px] w-full items-center gap-3 px-4 py-3.5 rounded-2xl text-rose-400/80 hover:text-rose-300 transition-colors group hover:bg-rose-500/10"
        >
          <IoLogOutOutline className="text-xl" />
          <span className="font-bold text-sm">تسجيل الخروج</span>
        </button>
      </div>
    </aside>
  )
}
