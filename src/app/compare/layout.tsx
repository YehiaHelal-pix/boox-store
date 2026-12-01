import type { Metadata } from 'next'

// The compare page itself is a client component, so its metadata lives in
// this server layout (SEO-PLAN §2).
export const metadata: Metadata = {
  title: 'قارن بين موديلات آيفون | بوكس ستور',
  description: 'قارن بين موديلات آيفون المختلفة واختار الأنسب لك في بوكس ستور.',
  alternates: {
    canonical: '/compare',
    languages: { ar: '/compare', en: '/compare' },
  },
  openGraph: {
    title: 'قارن بين موديلات آيفون | بوكس ستور',
    description: 'قارن بين موديلات آيفون المختلفة واختار الأنسب لك في بوكس ستور.',
    url: 'https://booxstore.dev/compare',
  },
}

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
