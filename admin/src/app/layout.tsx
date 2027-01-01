import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Alexandria, IBM_Plex_Sans_Arabic } from 'next/font/google'
import './admin-globals.css'

// Same brand fonts as the storefront (locked design): Alexandria
// headlines, IBM Plex Sans Arabic body. The admin app previously
// loaded no fonts at all, so --font-headline/--font-body were empty.
const alexandria = Alexandria({
  subsets: ['arabic', 'latin'],
  weight: ['500', '700', '800', '900'],
  display: 'swap',
  variable: '--font-headline',
})
const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
  variable: '--font-body',
})

export const metadata: Metadata = {
  title: 'Boox Store — لوحة المالك',
  robots: { index: false, follow: false },
  icons: { icon: '/assets/boox-store-logo-neon.png' },
}

export const viewport: Viewport = {
  themeColor: '#050507',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" data-theme="dark">
      <body className={`${alexandria.variable} ${ibmPlexSansArabic.variable}`}>{children}</body>
    </html>
  )
}
