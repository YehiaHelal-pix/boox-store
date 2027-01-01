import type { Metadata } from 'next'
import InstallmentsExperience from './InstallmentsExperience'

export const metadata: Metadata = {
  title: 'تقسيط المشتريات | Boox Store',
  description: 'استفسر عن خيارات تقسيط جهازك ببطاقة المشتريات. يراجع فريق Boox Store الخيارات والشروط المؤكدة قبل أي التزام.',
  alternates: {
    canonical: '/installments',
    languages: { ar: '/installments', en: '/installments' },
  },
  openGraph: {
    title: 'تقسيط المشتريات | Boox Store',
    description: 'قدّم استفساراً عن خيارات تقسيط جهازك ببطاقة المشتريات لدى Boox Store.',
    url: 'https://booxstore.dev/installments',
    siteName: 'Boox Store',
    locale: 'ar_EG',
    type: 'website',
  },
}

export default function InstallmentsPage() {
  return <InstallmentsExperience />
}
