import type { Metadata } from 'next'
import { Alexandria, IBM_Plex_Sans_Arabic } from 'next/font/google'
import './globals.css'
import './storefront.css'
import Navbar from '@/components/Navbar'
import BottomNav from '@/components/BottomNav'
import ToastContainer from '@/components/Toast'
import ScrollObserver from '@/components/ScrollObserver'
import AnnouncementBar from '@/components/AnnouncementBar'
import { AskBooxFloating } from '@/components/ui/AskBooxButton'
import FooterV2 from '@/components/ui/FooterV2'
const alexandria = Alexandria({
  subsets: ['arabic', 'latin'],
  weight: ['300', '500', '700', '800', '900'],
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
  metadataBase: new URL('https://booxstore.dev'),
  title: 'بوكس ستور | آيفون وصيانة في منشأة القناطر',
  description: 'بوكس ستور — آيفون جديد وكسر زيرو، وصيانة آيفون في منشأة القناطر، الجيزة.',
  // Homepage canonical + hreflang live here too (not only in page.tsx):
  // the root layout metadata is always rendered, while page-level metadata
  // was observed missing from the statically prerendered homepage on Vercel
  // (Dec 3, 2026) even though page.tsx exports it. Child segments with
  // their own `alternates` (services, products, compare, support) override
  // this; utility routes without one (auth, share, admin) inherit it.
  alternates: {
    canonical: '/',
    languages: { ar: '/', en: '/' },
  },
  keywords: ['بوكس ستور', 'Boox Store', 'آيفون', 'iPhone', 'صيانة آيفون', 'منشأة القناطر', 'آيفون جديد', 'كسر زيرو'],
  openGraph: {
    title: 'بوكس ستور | آيفون وصيانة في منشأة القناطر',
    description: 'بوكس ستور — آيفون جديد وكسر زيرو، وصيانة آيفون في منشأة القناطر، الجيزة.',
    url: 'https://booxstore.dev',
    siteName: 'Boox Store',
    locale: 'ar_EG',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" data-theme="dark">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#050507" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="apple-touch-icon" href="/assets/boox-store-logo-neon.png" />
      </head>
      <body className={`${alexandria.variable} ${ibmPlexSansArabic.variable}`}>
        <Navbar />
        <AnnouncementBar />
        <main>
          {children}
        </main>
        <FooterV2 />
        <BottomNav />
        <AskBooxFloating />
        <ToastContainer />
        <ScrollObserver />
      </body>
    </html>
  )
}
