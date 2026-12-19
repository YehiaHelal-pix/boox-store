'use client'

import Link from 'next/link'
import { ArrowLeft, Headphones, RefreshCw, Smartphone, Wrench } from 'lucide-react'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

const services = [
  { key: 'devices', icon: Smartphone, href: '/products' },
  { key: 'repair', icon: Wrench, href: '/maintenance' },
  { key: 'trade', icon: RefreshCw, href: '/services' },
  { key: 'support', icon: Headphones, href: '/support' },
] as const

const copy = {
  ar: {
    eyebrow: 'من أول اختيار إلى ما بعد الشراء',
    title: 'كل ما يحتاجه جهازك،',
    accent: 'في مكان واحد.',
    description: 'تسوّق الأجهزة المتاحة، أرسل طلب صيانة، أو اطلب تقييم جهازك للاستبدال.',
    cards: [
      ['تصفّح الأجهزة', 'شاهد الأجهزة المتاحة واختر ما يناسبك.', 'اكتشف الأجهزة'],
      ['اطلب صيانة', 'أرسل نوع الجهاز وتفاصيل المشكلة لفريقنا.', 'ابدأ طلب الصيانة'],
      ['استبدل جهازك', 'أرسل تفاصيل جهازك لبدء طلب التقييم.', 'اعرف خطوات الاستبدال'],
      ['تواصل مع الدعم', 'تابع طلبك أو أرسل استفسارك.', 'اذهب إلى الدعم'],
    ],
  },
  en: {
    eyebrow: 'From your first choice to after-sales care',
    title: 'Everything your device needs,',
    accent: 'in one place.',
    description: 'Browse available devices, request a repair, or ask us to evaluate a trade-in.',
    cards: [
      ['Browse devices', 'See what is available and choose what fits.', 'Explore devices'],
      ['Request repair', 'Send your device and issue details to our team.', 'Start a repair request'],
      ['Trade in', 'Share your device details to request an evaluation.', 'Explore trade-in'],
      ['Contact support', 'Follow up on a request or send a question.', 'Visit support'],
    ],
  },
} as const

export default function Services() {
  const en = useSiteLanguage() === 'en'
  const text = en ? copy.en : copy.ar
  return (
    <section id="services" className="boox-service-section" dir={en ? 'ltr' : 'rtl'} aria-labelledby="services-title">
      <div className="boox-service-heading">
        <p>{text.eyebrow}</p>
        <h2 id="services-title">{text.title}<br /><span>{text.accent}</span></h2>
        <div>{text.description}</div>
      </div>
      <div className="boox-service-grid">
        {services.map((service, index) => {
          const Icon = service.icon
          const item = text.cards[index]
          return (
            <Link key={service.key} href={service.href} className="boox-service-tile">
              <span className="boox-service-icon"><Icon size={22} strokeWidth={1.7} aria-hidden="true" /></span>
              <span className="boox-service-title">{item[0]}</span>
              <span className="boox-service-description">{item[1]}</span>
              <span className="boox-service-link">{item[2]} <ArrowLeft size={16} aria-hidden="true" /></span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
