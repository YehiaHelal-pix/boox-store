'use client'

import Link from 'next/link'
import { ArrowUpLeft, ClipboardList, Package, Smartphone, Wrench } from 'lucide-react'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

export default function SupportTopics() {
  const en = useSiteLanguage() === 'en'
  const topics = [
    { icon: Smartphone, title: en ? 'Devices & prices' : 'الأجهزة والأسعار', description: en ? 'Ask about models and availability' : 'اسأل عن الموديلات والتوفر', question: en ? 'Which devices are available?' : 'إيه الأجهزة المتاحة دلوقتي؟' },
    { icon: Package, title: en ? 'Track an order' : 'متابعة طلب', description: en ? 'Check the status of your order' : 'اعرف طلبك وصل لفين', question: en ? 'I want to track my order' : 'عايز أتابع طلبي' },
    { icon: ClipboardList, title: en ? 'Warranty' : 'الضمان', description: en ? 'Ask about warranty coverage' : 'استفسر عن تفاصيل الضمان', question: en ? 'What is the warranty policy?' : 'إيه شروط الضمان؟' },
  ]
  function ask(question: string) {
    window.dispatchEvent(new CustomEvent('boox-care-question', { detail: question }))
    document.getElementById('care-chat')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })
  }
  return <aside className="care-topics" aria-label={en ? 'Help topics' : 'موضوعات المساعدة'}>
    <div className="care-section-heading"><span>{en ? 'QUICK HELP' : 'مساعدة سريعة'}</span><h2>{en ? 'Choose a topic' : 'اختار اللي محتاجه'}</h2></div>
    {topics.map(({ icon: Icon, title, description, question }) => <button key={title} type="button" className="care-topic" onClick={() => ask(question)}>
      <span className="care-topic-icon"><Icon size={22} strokeWidth={1.7} aria-hidden="true" /></span>
      <span className="care-topic-copy"><strong>{title}</strong><small>{description}</small></span>
      <ArrowUpLeft size={17} className="care-topic-arrow" aria-hidden="true" />
    </button>)}
    <Link className="care-topic" href="/maintenance">
      <span className="care-topic-icon"><Wrench size={22} strokeWidth={1.7} aria-hidden="true" /></span>
      <span className="care-topic-copy"><strong>{en ? 'Repair request' : 'طلب صيانة'}</strong><small>{en ? 'Describe your device issue' : 'احكيلنا مشكلة جهازك'}</small></span>
      <ArrowUpLeft size={17} className="care-topic-arrow" aria-hidden="true" />
    </Link>
  </aside>
}
