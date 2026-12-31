'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUpLeft, Wrench, ClipboardList, ScanSearch, MessageCircleMore } from 'lucide-react'
import MaintenanceForm from '@/components/MaintenanceForm'
import MaintenanceIssueCards from '@/components/MaintenanceIssueCards'
import MaintenanceScrollPhone from '@/components/MaintenanceScrollPhone'
import { OWNER_LINKS } from '@/lib/site-links'

type Language = 'ar' | 'en'

export default function MaintenancePageContent() {
  const [language, setLanguage] = useState<Language>('ar')
  const english = language === 'en'

  useEffect(() => {
    const syncLanguage = (value?: unknown) => {
      const next = value === 'en' || window.localStorage.getItem('boox-language') === 'en' ? 'en' : 'ar'
      setLanguage(next)
    }
    syncLanguage()
    const handleLanguageChange = (event: Event) => syncLanguage((event as CustomEvent<unknown>).detail)
    window.addEventListener('boox-language-change', handleLanguageChange)
    return () => window.removeEventListener('boox-language-change', handleLanguageChange)
  }, [])

  return (
    <div className="boox-maintenance-page" lang={language} dir={english ? 'ltr' : 'rtl'}>
      <section className="boox-maintenance-hero" aria-labelledby="maintenance-title">
        <div className="boox-maintenance-copy">
          <p className="boox-maintenance-kicker"><Wrench size={16} aria-hidden="true" /> {english ? 'Device care, handled by Boox Store' : 'صيانة أجهزتك في بوكس ستور'}</p>
          <h1 id="maintenance-title" className="boox-maintenance-title">
            {english ? <>Your device,<br /><span>in expert hands.</span></> : <>جهازك في<br /><span>إيد فاهمة.</span></>}
          </h1>
          <p className="boox-maintenance-description">
            {english ? 'Repair for iPhone, iPad, Mac, Apple Watch and AirPods. Tell us what happened and get a request number to follow up.' : 'صيانة الآيفون والآيباد والماك وساعة أبل والإيربودز. ابعت طلبك وخد رقم تتابع بيه.'}
          </p>
          <Link href="#maintenance-request" className="boox-primary-action">
            {english ? 'Book a repair and get a request number' : 'اطلب صيانة وخد رقم لطلبك'} <ArrowDown size={18} aria-hidden="true" />
          </Link>
          <Link href="#repair-services-title" className="boox-maintenance-secondary-action">
            {english ? 'Explore repair services' : 'شوف بنصلّح إيه'} <ArrowUpLeft size={18} aria-hidden="true" />
          </Link>
          <div>
            <a href={OWNER_LINKS.maps} target="_blank" rel="noopener noreferrer" className="boox-maintenance-address">
              {english ? `Address / directions: ${OWNER_LINKS.addressEn}` : `العنوان / الاتجاهات: ${OWNER_LINKS.addressAr}`}
            </a>
          </div>
          <div className="boox-maintenance-devices" aria-label={english ? 'Devices accepted for repair' : 'الأجهزة التي يمكن إرسال طلب صيانة لها'}>
            <span>iPhone</span><span>iPad</span><span>MacBook</span><span>Apple Watch</span><span>AirPods</span>
          </div>
        </div>
        <figure className="maintenance-brand-medallion" aria-label={english ? 'Boox Store logo' : 'شعار بوكس ستور'}>
          <Image src="/assets/boox-store-logo-original-cropped.png" alt="Boox Store" width={521} height={530} />
        </figure>
      </section>
      <MaintenanceScrollPhone language={language} />
      <section className="repair-services-showcase" aria-labelledby="repair-services-title">
        <div className="repair-section-heading">
          <p>{english ? 'From the first description to the inspection' : 'من أول وصف العطل لحد الفحص'}</p>
          <h2 id="repair-services-title">{english ? 'What is going on with your device?' : 'إيه اللي مضايقك في جهازك؟'}</h2>
          <span>{english ? 'Choose the closest issue and our team will take it from there.' : 'اختار المشكلة الأقرب، وفريقنا يكمل معاك التفاصيل.'}</span>
        </div>
        <MaintenanceIssueCards language={language} />
      </section>
      <section className="boox-maintenance-steps" aria-label={english ? 'Repair request steps' : 'خطوات طلب الصيانة'}>
        <div className="boox-maintenance-steps-heading">
          <p>{english ? 'Clear from start to finish' : 'بسيطة وواضحة'}</p>
          <h2>{english ? 'From repair request to pickup' : 'من العطل للاستلام'}</h2>
        </div>
        <div className="boox-maintenance-step-grid">
          <article className="boox-maintenance-step"><span className="boox-maintenance-step-number">01</span><ClipboardList size={21} aria-hidden="true" /><h3>{english ? 'Send your request' : 'ابعت طلبك'}</h3><p>{english ? 'Choose your device and describe the issue in a few steps.' : 'اختار جهازك واحكيلنا العطل في كام خطوة.'}</p></article>
          <article className="boox-maintenance-step"><span className="boox-maintenance-step-number">02</span><ScanSearch size={21} aria-hidden="true" /><h3>{english ? 'We review the details' : 'نراجع التفاصيل'}</h3><p>{english ? 'Our team reviews the issue and any photos you share.' : 'فريقنا يشوف وصف المشكلة والصور لو رفعتها.'}</p></article>
          <article className="boox-maintenance-step"><span className="boox-maintenance-step-number">03</span><MessageCircleMore size={21} aria-hidden="true" /><h3>{english ? 'We explain the next step' : 'نكلمك بالخطوة الجاية'}</h3><p>{english ? 'We confirm your options and the cost before work begins.' : 'نوضحلك الاختيارات والتكلفة قبل ما تبدأ الصيانة.'}</p></article>
          <article className="boox-maintenance-step"><span className="boox-maintenance-step-number">04</span><Wrench size={21} aria-hidden="true" /><h3>{english ? 'Pick up your device' : 'استلم جهازك'}</h3><p>{english ? 'Check your device with us before you leave.' : 'جرّب جهازك قدامنا قبل ما تمشي.'}</p></article>
        </div>
      </section>
      <section className="repair-faq" aria-labelledby="repair-faq-title">
        <p>{english ? 'Before you send your request' : 'قبل ما تبعت طلبك'}</p><h2 id="repair-faq-title">{english ? 'Frequently asked questions' : 'أسئلة بتتسأل كتير'}</h2>
        <div>
          <details><summary>{english ? 'How much does a repair cost?' : 'التصليح بكام؟'}</summary><p>{english ? 'The price depends on your device and the issue. We confirm it after inspection.' : 'السعر بيختلف حسب الجهاز والعطل، وبنحدده بعد الفحص.'}</p></details>
          <details><summary>{english ? 'What should I do before handing over my device?' : 'أعمل إيه قبل ما أسلّم الجهاز؟'}</summary><p>{english ? 'Back up your photos and files first if your device is still working.' : 'خد نسخة احتياطية من صورك وملفاتك لو الجهاز لسه شغال.'}</p></details>
          <details><summary>{english ? 'How can I follow my request?' : 'أتابع طلبي إزاي؟'}</summary><p>{english ? 'Keep your request number and send it to us on WhatsApp.' : 'احتفظ برقم الطلب وابعتهولنا على واتساب.'}</p></details>
        </div>
      </section>
      <section id="maintenance-request" className="boox-maintenance-form" aria-label={english ? 'Repair request form' : 'نموذج طلب الصيانة'}>
        <MaintenanceForm initiallyOpen language={language} />
      </section>
      <a href="#maintenance-request" className="boox-maintenance-sticky-cta">
        <Wrench size={18} aria-hidden="true" /> {english ? 'Request a repair' : 'اطلب صيانة'}
      </a>
    </div>
  )
}
