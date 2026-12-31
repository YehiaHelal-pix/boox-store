'use client'

import Link from 'next/link'
import { ArrowUpLeft } from 'lucide-react'

const issues = [
  ['screen', 'الشاشة مكسورة', 'شرخ، خطوط، أو لمس مش مستجيب.', 'الشاشة مكسورة أو بها خدوش'],
  ['battery', 'البطارية', 'بتخلص بسرعة أو الجهاز بيطفي فجأة.', 'مشكلة في البطارية (استهلاك سريع / انتفاخ)'],
  ['charging', 'مشكلة في الشحن', 'الكابل مش ثابت أو الشحن بطيء.', 'مشكلة في الشحن أو منفذ الشحن'],
  ['camera', 'الكاميرا', 'صورة مهزوزة، غباش، أو عدسة مكسورة.', 'مشكلة في الكاميرا (أمامية / خلفية)'],
  ['back', 'ضهر الجهاز', 'الزجاج الخلفي مشروخ أو متكسر.', 'مشكلة في الزجاج الخلفي أو الغطاء'],
  ['water', 'وقع في مية', 'اقفله، ما تشحنوش، وكلمنا بسرعة.', 'دخول مياه أو سوائل'],
  ['faceid', 'Face ID والسماعات', 'مش بيتعرف عليك أو الصوت واطي.', 'مشكلة في Face ID / Touch ID'],
  ['software', 'السوفت وير', 'تهنيج، ريستارت، أو تحديث وقف.', 'مشكلة برمجية (تهنيج / ريستارت)'],
]

export default function MaintenanceIssueCards({ language = 'ar' }: { language?: 'ar' | 'en' }) {
  const englishIssues = [
    ['Cracked screen', 'Cracks, lines or unresponsive touch.'],
    ['Battery', 'Drains quickly or shuts down unexpectedly.'],
    ['Charging issue', 'Loose cable connection or slow charging.'],
    ['Camera', 'Blur, shaky images or a damaged lens.'],
    ['Back glass', 'The rear glass is cracked or broken.'],
    ['Liquid damage', 'Power it off, do not charge it, and contact us.'],
    ['Face ID & audio', 'Recognition is not working or the sound is low.'],
    ['Software', 'Freezing, restarting or an interrupted update.'],
  ]
  return (
    <div className="repair-service-grid">
      {issues.map(([image, title, description, value], index) => (
        <Link
          className="repair-service-card"
          href="#maintenance-request"
          key={image}
          onClick={() => window.dispatchEvent(new CustomEvent('boox-repair-issue', { detail: value }))}
        >
          <div className="repair-service-image">
            <img src={`/assets/repair-issues/${image}.webp`} alt="" loading={index < 3 ? 'eager' : 'lazy'} />
          </div>
          <div className="repair-service-copy"><span>0{index + 1}</span><h3>{language === 'en' ? englishIssues[index][0] : title}</h3><p>{language === 'en' ? englishIssues[index][1] : description}</p></div>
          <ArrowUpLeft size={18} aria-hidden="true" />
        </Link>
      ))}
    </div>
  )
}
