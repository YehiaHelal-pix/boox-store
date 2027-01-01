import type { Metadata } from 'next'
import MaintenancePageContent from '@/components/MaintenancePageContent'

export const metadata: Metadata = {
  title: 'صيانة آيفونك وأجهزتك | بوكس ستور',
  description: 'اطلب صيانة جهازك من بوكس ستور. احكيلنا المشكلة وارفع صورة لو حابب.',
  alternates: {
    canonical: '/maintenance',
    languages: { ar: '/maintenance', en: '/maintenance' },
  },
}

export default function MaintenancePage() {
  return <MaintenancePageContent />
}
