'use client'

import { useState, type ReactNode } from 'react'
import './admin-studio.css'
import Sidebar from '@/components/admin/Sidebar'
import Topbar from '@/components/admin/Topbar'
import MobileSidebar from '@/components/admin/MobileSidebar'

// The admin shell (sidebar + topbar). Pure client component — the role
// gate lives in the server layout (src/app/admin/layout.tsx), which only
// renders this for an active admin with an active shop.
export default function AdminShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="admin-studio flex min-h-screen overflow-x-hidden" dir="rtl">
      <Sidebar />
      <MobileSidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onMenuClick={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-6 md:p-8 lg:p-10">
          <div className="mx-auto max-w-7xl w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
