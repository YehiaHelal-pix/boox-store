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
  IoWalletOutline,
  IoCloseOutline
} from 'react-icons/io5'
import { motion, AnimatePresence } from 'framer-motion'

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

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MobileSidebar({ isOpen, onClose }: MobileSidebarProps) {
  const pathname = usePathname()

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 lg:hidden"
          />

          {/* Drawer Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 bottom-0 flex w-[85vw] max-w-80 flex-col border-l border-white/10 bg-[rgba(8,8,16,0.92)] shadow-[0_0_80px_rgba(99,102,241,0.25)] backdrop-blur-2xl z-50 lg:hidden"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Image src="/assets/boox-store-logo-neon.png" alt="Boox Store" width={64} height={43} className="h-auto w-16 drop-shadow-[0_0_14px_rgba(139,92,246,0.55)]" />
                <div>
                  <h1 className="text-white font-black text-md leading-none" style={{ fontFamily: 'var(--font-headline), sans-serif' }}>لوحة المالك</h1>
                  <p className="text-cyan-300 text-[9px] font-bold uppercase tracking-[0.3em] mt-1.5">Boox Store</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="adm-icon-btn grid h-12 w-12 place-items-center rounded-xl text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
                aria-label="إغلاق القائمة"
              >
                <IoCloseOutline className="text-2xl" />
              </button>
            </div>

            {/* Navigation List */}
            <nav className="flex-1 p-6 space-y-2 overflow-y-auto">
              {navItems.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
                return (
                  <Link key={item.href} href={item.href} onClick={onClose}>
                    <div className={`adm-nav-item relative flex min-h-[54px] items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group ${
                      isActive ? 'text-white border border-violet-400/35 bg-[linear-gradient(135deg,rgba(139,92,246,0.28),rgba(14,165,233,0.16))]' : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}>
                      <item.icon className={`text-xl transition-colors ${isActive ? 'text-cyan-300' : 'group-hover:text-violet-300'}`} />
                      <span className="font-bold text-sm">{item.label}</span>
                      {isActive && (
                         <div className="absolute right-4 w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.9)]" />
                      )}
                    </div>
                  </Link>
                )
              })}
            </nav>

            {/* Bottom Actions */}
            <div className="p-6 border-t border-white/5 space-y-2">
              <Link href="/admin/settings" onClick={onClose}>
                 <div className="adm-nav-item flex min-h-[54px] items-center gap-3 px-4 py-3 rounded-2xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors group">
                    <IoSettingsOutline className="text-xl group-hover:text-violet-300" />
                    <span className="font-bold text-sm">الإعدادات</span>
                 </div>
              </Link>
              <button 
                onClick={() => {
                  onClose();
                  window.location.assign('/auth/logout');
                }}
                className="adm-nav-item flex min-h-[54px] w-full items-center gap-3 px-4 py-3 rounded-2xl text-rose-400/80 hover:text-rose-300 transition-colors group hover:bg-rose-500/10 text-right"
              >
                <IoLogOutOutline className="text-xl" />
                <span className="font-bold text-sm">تسجيل الخروج</span>
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
