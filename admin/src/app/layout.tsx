import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Cairo, Readex_Pro } from 'next/font/google'
import './admin-globals.css'

// Owner-chosen admin pairing (2027-01-01, after comparing live
// specimens): Cairo for headlines, buttons and large metric
// numbers; Readex Pro for body text, labels, tables and inputs.
// Full real weight range the admin type scale uses (600 semibold
// included) so the browser never has to synthesise a weight.
// The storefront keeps its own Alexandria/IBM Plex pairing.
const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-headline',
})
const readexPro = Readex_Pro({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-body',
})

export const metadata: Metadata = {
  title: 'Boox Store — لوحة المالك',
  robots: { index: false, follow: false },
  icons: { icon: '/assets/boox-store-logo-neon.png' },
}

export const viewport: Viewport = {
  themeColor: '#0C0E13',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" data-theme="dark">
      <body className={`${cairo.variable} ${readexPro.variable}`}>{children}</body>
    </html>
  )
}
