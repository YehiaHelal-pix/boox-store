import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowDown, Wrench, ClipboardList, ScanSearch, MessageCircleMore } from 'lucide-react'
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
          <p className="boox-maintenance-kicker"><Wrench size={16} aria-hidden="true" /> صيانة Apple على أصولها</p>
          <h1 id="maintenance-title" className="boox-maintenance-title">
            جهازك عطّل؟<br /><span>سيبه علينا.</span>
          </h1>
          <p className="boox-maintenance-description">
            احكيلنا المشكلة وارفع صورة لو حابب. هنراجع طلبك ونكلمك بخطوة واضحة — من غير لف ودوران.
          </p>
          <Link href="#maintenance-request" className="boox-primary-action">
            احكي لنا المشكلة <ArrowDown size={18} aria-hidden="true" />
          </Link>
          <div className="boox-maintenance-devices" aria-label="الأجهزة التي يمكن إرسال طلب صيانة لها">
            <span>iPhone</span><span>iPad</span><span>MacBook</span><span>Apple Watch</span><span>AirPods</span>
          </div>
        </div>
        <MaintenanceExplodedPhone />
      </section>
      <section className="boox-maintenance-steps" aria-label="خطوات طلب الصيانة">
        <div className="boox-maintenance-steps-heading">
          <p>بسيطة وواضحة</p>
          <h2>من أول رسالة لحد ما نكلمك</h2>
        </div>
        <div className="boox-maintenance-step-grid">
          <article className="boox-maintenance-step">
            <span className="boox-maintenance-step-number">01</span>
            <ClipboardList size={21} aria-hidden="true" />
            <h3>ابعت طلبك</h3>
            <p>اختار جهازك واحكيلنا العطل في كام خطوة.</p>
          </article>
          <article className="boox-maintenance-step">
            <span className="boox-maintenance-step-number">02</span>
            <ScanSearch size={21} aria-hidden="true" />
            <h3>نراجع التفاصيل</h3>
            <p>فريقنا يشوف وصف المشكلة والصور لو رفعتها.</p>
          </article>
          <article className="boox-maintenance-step">
            <span className="boox-maintenance-step-number">03</span>
            <MessageCircleMore size={21} aria-hidden="true" />
            <h3>نكلمك بالخطوة الجاية</h3>
            <p>نوضحلك الاختيارات والتكلفة قبل ما تبدأ الصيانة.</p>
          </article>
        </div>
      </section>
      <section id="maintenance-request" className="boox-maintenance-form" aria-label="نموذج طلب الصيانة">
        <MaintenanceForm initiallyOpen />
      </section>
    </main>
  )
}
