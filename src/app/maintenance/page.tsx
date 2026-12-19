import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, Wrench } from 'lucide-react'
import MaintenanceForm from '@/components/MaintenanceForm'

export const metadata: Metadata = {
  title: 'صيانة أجهزة Apple | بوكس ستور',
  description: 'أرسل طلب صيانة لجهازك من بوكس ستور. اذكر نوع الجهاز والمشكلة وأرفق صوراً إن رغبت.',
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
            جهازك يحتاج<br /><span>عناية تعرفه.</span>
          </h1>
          <p className="boox-maintenance-description">
            أخبرنا بنوع جهازك والعطل الذي تواجهه. أضف صوراً توضح المشكلة إن أحببت، وسنراجع طلبك لنتواصل معك بالتفاصيل.
          </p>
          <Link href="#maintenance-request" className="boox-primary-action">
            ابدأ طلب الصيانة <ArrowDown size={18} aria-hidden="true" />
          </Link>
          <div className="boox-maintenance-devices" aria-label="الأجهزة التي يمكن إرسال طلب صيانة لها">
            <span>iPhone</span><span>iPad</span><span>MacBook</span><span>Apple Watch</span><span>AirPods</span>
          </div>
        </div>
        <div className="boox-maintenance-visual" aria-hidden="true">
          <div className="boox-maintenance-halo" />
          <Image
            src="/images/iphone-official/iphone-18-pro-hero-burgundy.jpg"
            alt=""
            width={768}
            height={512}
            priority
            sizes="(max-width: 760px) 82vw, 38vw"
            className="boox-maintenance-image"
          />
        </div>
      </section>
      <section id="maintenance-request" className="boox-maintenance-form" aria-label="نموذج طلب الصيانة">
        <MaintenanceForm initiallyOpen />
      </section>
    </main>
  )
}
