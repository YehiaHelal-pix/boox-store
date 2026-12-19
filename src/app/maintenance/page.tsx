import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowDown, Wrench } from 'lucide-react'
import MaintenanceForm from '@/components/MaintenanceForm'
import MaintenanceExplodedPhone from '@/components/MaintenanceExplodedPhone'

export const metadata: Metadata = {
  title: 'صيانة آيفونك وأجهزتك | بوكس ستور',
  description: 'اطلب صيانة جهازك من بوكس ستور. احكيلنا المشكلة وارفع صورة لو حابب.',
  alternates: {
    canonical: '/maintenance',
    languages: { ar: '/maintenance', en: '/maintenance' },
  },
}

export default function MaintenancePage() {
  return (
    <main className="boox-maintenance-page" dir="rtl">
      <section className="boox-maintenance-hero" aria-labelledby="maintenance-title">
        <div className="boox-maintenance-copy">
          <p className="boox-maintenance-kicker"><Wrench size={16} aria-hidden="true" /> صيانة أجهزة Apple</p>
          <h1 id="maintenance-title" className="boox-maintenance-title">
            جهازك محتاج صيانة؟<br /><span>احكيلنا اللي حصل.</span>
          </h1>
          <p className="boox-maintenance-description">
            قولنا نوع جهازك وإيه اللي حصل. ارفع صورة لو حابب، وهنراجع طلبك ونتواصل معاك بالتفاصيل.
          </p>
          <Link href="#maintenance-request" className="boox-primary-action">
            يلا نبدأ طلب الصيانة <ArrowDown size={18} aria-hidden="true" />
          </Link>
          <div className="boox-maintenance-devices" aria-label="الأجهزة التي يمكن إرسال طلب صيانة لها">
            <span>iPhone</span><span>iPad</span><span>MacBook</span><span>Apple Watch</span><span>AirPods</span>
          </div>
        </div>
        <MaintenanceExplodedPhone />
      </section>
      <section id="maintenance-request" className="boox-maintenance-form" aria-label="نموذج طلب الصيانة">
        <MaintenanceForm initiallyOpen />
      </section>
    </main>
  )
}
