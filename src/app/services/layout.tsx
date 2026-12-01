import type { Metadata } from 'next'

// The services page itself is a client component, so its metadata lives in
// this server layout (SEO-PLAN §2).
export const metadata: Metadata = {
  title: 'صيانة آيفون في منشأة القناطر | بوكس ستور',
  description: 'صيانة آيفون، فك قفل التنشيط، استبدال جهازك القديم — بوكس ستور، منشأة القناطر.',
  alternates: {
    canonical: '/services',
    languages: { ar: '/services', en: '/services' },
  },
  openGraph: {
    title: 'صيانة آيفون في منشأة القناطر | بوكس ستور',
    description: 'صيانة آيفون، فك قفل التنشيط، استبدال جهازك القديم — بوكس ستور، منشأة القناطر.',
    url: 'https://booxstore.dev/services',
  },
}

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
