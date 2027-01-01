import type { Metadata } from 'next'
import InstallmentsExperience from './InstallmentsExperience'
import './installments.css'

export const metadata: Metadata = {
  title: 'تقسيط المشتريات بفيزا المشتريات | بوكس ستور',
  description: 'اسأل بوكس ستور عن فرص تقسيط الأجهزة بفيزا المشتريات من البنوك المصرية المشاركة. اعرف الشروط والتكلفة المتاحة قبل إتمام الشراء.',
  alternates: {
    canonical: '/installments',
    languages: { ar: '/installments', en: '/installments' },
  },
  openGraph: {
    title: 'قرّب جهازك اللي نفسك فيه | تقسيط بوكس ستور',
    description: 'استفسر عن تقسيط أجهزة بوكس ستور بفيزا المشتريات من البنوك المصرية المشاركة.',
    url: 'https://booxstore.dev/installments',
    siteName: 'Boox Store',
    locale: 'ar_EG',
    type: 'website',
  },
}

export default function InstallmentsPage() {
  return <InstallmentsExperience />
}
