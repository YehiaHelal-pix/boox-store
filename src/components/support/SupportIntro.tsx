'use client'

import { Headphones, MessageCircle } from 'lucide-react'
import { useSiteLanguage } from '@/hooks/useSiteLanguage'

export default function SupportIntro() {
  const en = useSiteLanguage() === 'en'
  return <section className="care-hero" dir={en ? 'ltr' : 'rtl'} aria-labelledby="care-title">
    <div className="care-hero-copy">
      <div className="care-eyebrow"><Headphones size={17} aria-hidden="true" /> BOOX STORE / CARE</div>
      <h1 id="care-title">{en ? <>How can we <span>help you?</span></> : <>إزاي نقدر <span>نساعدك؟</span></>}</h1>
      <p>{en ? 'From choosing a device to following an order, find the help you need in one place.' : 'من اختيار جهازك لمتابعة طلبك، كل اللي محتاجه من بوكس ستور هتلاقيه هنا.'}</p>
      <a className="care-hero-link" href="#care-chat"><MessageCircle size={18} aria-hidden="true" />{en ? 'Open store chat' : 'افتح محادثة المتجر'}</a>
    </div>
    <div className="care-hero-art" aria-hidden="true">
      <div className="care-orbit care-orbit-one" /><div className="care-orbit care-orbit-two" /><div className="care-orbit care-orbit-three" />
      <div className="care-art-tile"><Headphones strokeWidth={1.45} /></div>
    </div>
  </section>
}
