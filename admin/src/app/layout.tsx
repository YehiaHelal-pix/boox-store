import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '../../../src/app/globals.css'

export const metadata: Metadata = {
  title: 'Boox Store — لوحة المالك',
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  )
}
