'use client'

import { useState, type ReactNode } from 'react'
import Sidebar from '@/components/admin/Sidebar'
import Topbar from '@/components/admin/Topbar'
import MobileSidebar from '@/components/admin/MobileSidebar'

export default function AdminShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div dir="rtl" className="boox-admin min-h-screen overflow-x-clip bg-[#080b12] text-white">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-64 right-[18%] h-[34rem] w-[34rem] rounded-full bg-cyan-500/[0.055] blur-[120px]" />
        <div className="absolute bottom-[-20rem] left-[-10rem] h-[34rem] w-[34rem] rounded-full bg-indigo-500/[0.045] blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.025] [background-image:linear-gradient(rgba(255,255,255,.22)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.22)_1px,transparent_1px)] [background-size:48px_48px]" />
      </div>
      <Sidebar />
      <MobileSidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <div className="relative z-10 min-h-screen min-w-0 lg:pr-[17.5rem]">
        <Topbar onMenuClick={() => setMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-[1600px] px-4 pb-10 pt-6 sm:px-6 lg:px-9 lg:pt-8">
          {children}
        </main>
        <footer className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 border-t border-white/[0.055] px-4 py-5 text-[11px] text-slate-600 sm:px-6 lg:px-9">
          <span>BOOX STORE · مساحة الإدارة</span>
          <span>تجربة تشغيل آمنة ومترابطة</span>
        </footer>
      </div>
    </div>
  )
}
