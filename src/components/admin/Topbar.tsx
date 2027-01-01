'use client'

import { IoNotificationsOutline, IoSearchOutline, IoPersonCircleOutline, IoMenuOutline } from 'react-icons/io5'
import { useState, useEffect } from 'react'
import Image from 'next/image'

interface TopbarProps {
  onMenuClick?: () => void;
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  const [userEmail, setUserEmail] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/admin/session')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { email?: string | null } | null) => {
        setUserEmail(data?.email ?? null)
      })
      .catch(() => setUserEmail(null))
  }, [])

  return (
    <header className="h-20 border-b border-white/5 bg-[#06090f]/30 backdrop-blur-md sticky top-0 z-40 px-4 md:px-8 lg:px-10">
      <div className="flex items-center justify-between w-full h-full max-w-7xl mx-auto">
        
        {/* Left/Start Side: Mobile menu icon and search on larger screens */}
        <div className="flex items-center gap-3 lg:gap-4 flex-1">
          <button 
            onClick={onMenuClick}
            className="adm-icon-btn grid h-12 w-12 place-items-center -mr-2 rounded-xl text-gray-300 hover:text-white hover:bg-white/5 transition-all lg:hidden"
            aria-label="القائمة"
          >
            <IoMenuOutline className="text-2xl" />
          </button>

          <div className="relative max-w-md w-full hidden md:block">
            <IoSearchOutline className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg" />
            <input 
              type="text" 
              placeholder="بحث في لوحة التحكم..."
              aria-label="بحث في لوحة التحكم" 
              className="w-full rounded-2xl border border-white/10 bg-white/5 py-3 pr-12 pl-4 text-sm text-white outline-none transition focus:border-violet-400/70 focus:shadow-[0_0_0_4px_rgba(99,102,241,0.16)]"
            />
          </div>
        </div>

        {/* Center Side: Logo and brand name (Visible on mobile/tablet only) */}
        <div className="flex items-center gap-2 lg:hidden flex-1 justify-center">
          <Image src="/assets/boox-store-logo-neon.png" alt="Boox Store" width={58} height={39} className="h-auto w-[58px] drop-shadow-[0_0_12px_rgba(139,92,246,0.55)]" />
          <span className="text-white font-black text-sm" style={{ fontFamily: 'var(--font-headline), sans-serif' }}>لوحة المالك</span>
        </div>

        {/* Right Side: Icons, Profile */}
        <div className="flex items-center gap-2 md:gap-6 flex-1 lg:flex-initial justify-end">
          <button aria-label="التنبيهات" className="adm-icon-btn relative grid h-12 w-12 place-items-center rounded-xl text-gray-300 hover:bg-white/5 hover:text-white transition-colors">
            <IoNotificationsOutline className="text-2xl" />
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-cyan-300 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.9)]"></span>
          </button>

          <div className="h-8 w-[1px] bg-white/10 hidden sm:block"></div>

          <div className="flex items-center gap-3">
            <div className="text-left hidden sm:block">
              <p className="text-[10px] text-gray-500 font-bold text-left leading-none">أدمن المتجر</p>
              <p className="text-xs text-white font-black mt-1 leading-none">{userEmail || 'تحميل...'}</p>
            </div>
            <div className="grid h-12 w-12 place-items-center overflow-hidden rounded-full border border-violet-400/35 bg-[linear-gradient(135deg,rgba(139,92,246,0.35),rgba(14,165,233,0.22))] text-white shadow-[0_10px_24px_rgba(99,102,241,0.4)]">
              <IoPersonCircleOutline className="text-2xl" />
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
