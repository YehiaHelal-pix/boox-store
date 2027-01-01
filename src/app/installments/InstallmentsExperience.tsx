'use client'

import { useEffect, useRef, useState } from 'react'
import type { FormEvent, PointerEvent } from 'react'
import {
  ArrowDown, ArrowLeft, ArrowUpRight, BadgeCheck, Banknote, Check,
  ChevronDown, CircleHelp, CreditCard, LockKeyhole, MessageCircle,
  ShieldCheck, Sparkles, Wallet, Zap,
} from 'lucide-react'

const steps = [
  { number: '01', title: 'اختار جهازك', body: 'حدد الموبايل والنسخة اللي على مزاجك.', icon: SmartphoneMark },
  { number: '02', title: 'قولنا بنكك', body: 'اكتب اسم البنك مصدر فيزا المشتريات.', icon: Banknote },
  { number: '03', title: 'راجع التفاصيل', body: 'هنوضحلك العرض والتكلفة قبل ما تقرر.', icon: BadgeCheck },
]

function SmartphoneMark() {
  return <CreditCard size={22} strokeWidth={1.7} />
}

const faqs = [
  {
    question: 'هل لازم تكون معايا فيزا مشتريات؟',
    answer: 'أيوه، الاستفسار هنا عن التقسيط باستخدام بطاقة مشتريات ائتمانية. البنك ونوع البطاقة بيحددوا إمكانية التقسيط.',
  },
  {
    question: 'هل التقسيط متاح مع كل البنوك؟',
    answer: 'العروض بتختلف حسب البنك والبطاقة والفترة. ابعتلنا اسم البنك، وفريق بوكس هيراجعلك المتاح وقت طلبك.',
  },
  {
    question: 'هل فيه فوايد أو مصاريف إدارية؟',
    answer: 'ده بيتحدد حسب عرض البنك والبطاقة والمدة. هنوضحلك التفاصيل المتاحة قبل إتمام الشراء، ومش هنقول إن العرض بدون فوائد أو مصاريف إلا لما يكون ده مؤكداً.',
  },
  {
    question: 'هل كل المنتجات ينفع تتقسط؟',
    answer: 'التوفر بيختلف حسب المنتج وقيمته وشروط البنك. ابعتلنا رابط الجهاز اللي عايزه وهنراجعلك الاختيارات.',
  },
  {
    question: 'هل الاستفسار معناه إن التقسيط اتوافق عليه؟',
    answer: 'لأ. الاستفسار لمعرفة العرض المتاح فقط. الموافقة النهائية من البنك مصدر البطاقة وطبقاً لسياساته وحد الائتمان المتاح.',
  },
]

export default function InstallmentsExperience() {
  const progressRef = useRef<HTMLDivElement>(null)
  const [bank, setBank] = useState('')
  const [product, setProduct] = useState('')
  const [duration, setDuration] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-finance-reveal]'))
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduced || !('IntersectionObserver' in window)) {
      nodes.forEach((node) => node.classList.add('is-visible'))
      return
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.14, rootMargin: '0px 0px -36px 0px' })

    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    let frame = 0
    const update = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const root = document.documentElement
        const total = root.scrollHeight - window.innerHeight
        const amount = total > 0 ? (window.scrollY / total) * 100 : 0
        if (progressRef.current) progressRef.current.style.width = Math.min(100, Math.max(0, amount)) + '%'
      })
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const handleCardPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    event.currentTarget.style.setProperty('--card-rotate-y', (x * 11).toFixed(2) + 'deg')
    event.currentTarget.style.setProperty('--card-rotate-x', (y * -11).toFixed(2) + 'deg')
    event.currentTarget.style.setProperty('--card-glow-x', ((x + 0.5) * 100).toFixed(1) + '%')
    event.currentTarget.style.setProperty('--card-glow-y', ((y + 0.5) * 100).toFixed(1) + '%')
  }

  const resetCardPointer = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--card-rotate-y', '0deg')
    event.currentTarget.style.setProperty('--card-rotate-x', '0deg')
    event.currentTarget.style.setProperty('--card-glow-x', '50%')
    event.currentTarget.style.setProperty('--card-glow-y', '50%')
  }

  const handleInquiry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!bank.trim() || sending) return
    setSending(true)

    const message = [
      'أهلاً بوكس ستور، عايز أستفسر عن التقسيط بفيزا المشتريات.',
      '',
      'البنك مصدر البطاقة: ' + bank.trim(),
      product.trim() ? 'المنتج المطلوب: ' + product.trim() : '',
      duration ? 'المدة اللي بفكر فيها: ' + duration : '',
      '',
      'محتاج أعرف العرض المتاح والتكلفة والشروط قبل إتمام الشراء.',
    ].filter(Boolean).join('\n')

    const phone = '201113614021'
    window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer')
    window.setTimeout(() => setSending(false), 650)
  }

  return (
    <main className="boox-finance-page" dir="rtl">
      <div className="boox-finance-progress" aria-hidden="true"><div ref={progressRef} /></div>

      <section className="finance-hero">
        <div className="finance-hero-noise" aria-hidden="true" />
        <div className="finance-hero-orbit finance-orbit-one" aria-hidden="true" />
        <div className="finance-hero-orbit finance-orbit-two" aria-hidden="true" />
        <div className="finance-hero-inner">
          <div className="finance-hero-copy">
            <span className="finance-eyebrow"><span className="finance-eyebrow-dot" /> مرونة أكتر في الشراء</span>
            <h1>الجهاز اللي نفسك فيه...<br /><em>قرّبه لخطوتك الجاية.</em></h1>
            <p className="finance-hero-lead">مع فيزا المشتريات من البنوك المشاركة، اسأل عن فرص التقسيط المتاحة على أجهزة بوكس ستور.</p>
            <div className="finance-hero-actions">
              <a href="#finance-inquiry" className="finance-primary-cta">اعرف نظام التقسيط <ArrowLeft size={18} /></a>
              <a href="#how-it-works" className="finance-secondary-cta">شوف الخطوات <ArrowDown size={16} /></a>
            </div>
            <div className="finance-hero-proof">
              <span><ShieldCheck size={16} /> تفاصيل واضحة قبل الشراء</span>
              <span><MessageCircle size={16} /> اسأل فريق بوكس</span>
            </div>
          </div>

          <div className="finance-hero-art" aria-label="تصميم توضيحي ثلاثي الأبعاد لبطاقة مشتريات">
            <div className="finance-art-glow" aria-hidden="true" />
            <div className="finance-card-scene">
              <div className="finance-credit-card" onPointerMove={handleCardPointer} onPointerLeave={resetCardPointer}>
                <div className="finance-card-shimmer" aria-hidden="true" />
                <div className="finance-card-top">
                  <span className="finance-card-brand">BOOX<span>.</span></span>
                  <span className="finance-card-chip"><span /></span>
                </div>
                <div className="finance-card-contactless" aria-hidden="true">)))</div>
                <div className="finance-card-number">PURCHASE&nbsp; / &nbsp;FLEX</div>
                <div className="finance-card-bottom">
                  <span>ILLUSTRATIVE DESIGN</span>
                  <span className="finance-card-mark"><i /><i /></span>
                </div>
              </div>
              <div className="finance-orbit-ring finance-ring-a" aria-hidden="true" />
              <div className="finance-orbit-ring finance-ring-b" aria-hidden="true" />
              <div className="finance-floating-tag finance-tag-top"><Wallet size={15} /> اختيارات مرنة</div>
              <div className="finance-floating-tag finance-tag-bottom"><Sparkles size={15} /> حسب بطاقتك</div>
            </div>
            <div className="finance-art-caption">YOUR NEXT UPGRADE, CLOSER.</div>
          </div>
        </div>
        <a href="#finance-intro" className="finance-scroll-cue" aria-label="انزل لتفاصيل التقسيط"><span /> انزل واكتشف</a>
      </section>

      <section id="finance-intro" className="finance-intro finance-section">
        <div className="finance-section-kicker" data-finance-reveal>01 / الفكرة ببساطة</div>
        <div className="finance-intro-grid">
          <h2 data-finance-reveal>مش لازم تأجل<br /><span>التجديد اللي مستنيه.</span></h2>
          <div className="finance-intro-copy" data-finance-reveal>
            <p>اختار موبايلك من بوكس ستور، واسألنا عن إمكانية تقسيطه بفيزا المشتريات. هنراجع البنك والبطاقة والعروض المتاحة، ونشرحلك الصورة كاملة قبل ما تاخد قرارك.</p>
            <strong>قرارك يبقى على نور. من أول سؤال لحد ما تختار.</strong>
          </div>
        </div>
        <div className="finance-stat-strip" data-finance-reveal>
          <div><span>01</span><b>اختار جهازك</b><small>من منتجات بوكس ستور</small></div>
          <div><span>02</span><b>حدد بنكك</b><small>مصدر فيزا المشتريات</small></div>
          <div><span>03</span><b>راجع عرضك</b><small>قبل إتمام الشراء</small></div>
        </div>
      </section>

      <section id="how-it-works" className="finance-steps-section finance-section">
        <div className="finance-section-heading" data-finance-reveal>
          <div><span className="finance-section-kicker">02 / خطوات سهلة</span><h2>ثلاث خطوات.<br /><span>والصورة تبقى واضحة.</span></h2></div>
          <p>بنبدأ بسؤالك، ونوصلك للمعلومة المتاحة من غير وعود مش مؤكدة.</p>
        </div>
        <div className="finance-steps-grid">
          {steps.map((step) => {
            const Icon = step.icon
            return (
              <article className="finance-step-card" key={step.number} data-finance-reveal>
                <div className="finance-step-top"><span>{step.number}</span><Icon /></div>
                <div className="finance-step-icon"><Icon size={28} strokeWidth={1.6} /></div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
                <div className="finance-step-line" />
              </article>
            )
          })}
        </div>
      </section>

      <section className="finance-feature-section finance-section">
        <div className="finance-feature-visual" data-finance-reveal>
          <div className="finance-feature-disc" />
          <div className="finance-feature-card">
            <span>BOOX STORE / FLEXIBLE CHECKOUT</span>
            <CreditCard size={54} strokeWidth={1.1} />
            <b>اختيارك.<br />وقرارك.</b>
            <small>كل التفاصيل قبل ما تكمّل.</small>
          </div>
          <div className="finance-feature-orb" />
        </div>
        <div className="finance-feature-copy" data-finance-reveal>
          <span className="finance-section-kicker">03 / ليه تسأل بوكس؟</span>
          <h2>مش بنبيعلك<br /><span>وعد... بنوضحلك الاختيار.</span></h2>
          <div className="finance-feature-points">
            <div><span><Check size={16} /></span><p><b>معلومة قبل القرار</b><small>اسأل عن الرسوم والتكلفة والمدة المتاحة.</small></p></div>
            <div><span><Check size={16} /></span><p><b>مراجعة حسب بطاقتك</b><small>العرض بيتحدد حسب البنك ونوع البطاقة.</small></p></div>
            <div><span><Check size={16} /></span><p><b>فريق معاك</b><small>هنساعدك تفهم الخطوات وتختار براحتك.</small></p></div>
          </div>
        </div>
      </section>

      <section id="finance-inquiry" className="finance-inquiry-section finance-section">
        <div className="finance-inquiry-copy" data-finance-reveal>
          <span className="finance-section-kicker">04 / ابدأ سؤالك</span>
          <h2>قولنا بنكك.<br /><span>ونشوف المتاح ليك.</span></h2>
          <p>اكتب اسم البنك والجهاز اللي في بالك، وفريق بوكس هيرد عليك بتفاصيل العرض المتاح.</p>
          <div className="finance-safe-note"><LockKeyhole size={17} /><span>متبعتش رقم الكارت أو الـ CVV أو أي بيانات سرية. اسم البنك بس كفاية للاستفسار الأولي.</span></div>
        </div>
        <form className="finance-inquiry-form" onSubmit={handleInquiry} data-finance-reveal>
          <div className="finance-form-heading"><span>BOOX / FINANCE DESK</span><b>خلّينا نبدأ</b></div>
          <label>البنك مصدر فيزا المشتريات <sup>*</sup>
            <input value={bank} onChange={(event) => setBank(event.target.value)} placeholder="اكتب اسم البنك" required maxLength={80} autoComplete="organization" />
          </label>
          <label>الجهاز اللي بتفكر فيه <small>اختياري</small>
            <input value={product} onChange={(event) => setProduct(event.target.value)} placeholder="مثلاً: iPhone 16 Pro" maxLength={120} />
          </label>
          <label>المدة اللي بتفكر فيها <small>اختياري — مش عرض مؤكد</small>
            <select value={duration} onChange={(event) => setDuration(event.target.value)}>
              <option value="">لسه محتاج أعرف المتاح</option>
              <option value="3 شهور">3 شهور</option>
              <option value="6 شهور">6 شهور</option>
              <option value="9 شهور">9 شهور</option>
              <option value="12 شهر">12 شهر</option>
              <option value="18 شهر">18 شهر</option>
              <option value="24 شهر">24 شهر</option>
              <option value="مدة تانية">مدة تانية</option>
            </select>
          </label>
          <button type="submit" disabled={sending || !bank.trim()}><MessageCircle size={18} /> ابعت استفسارك على واتساب <ArrowUpRight size={17} /></button>
          <small className="finance-form-footnote">إرسال الاستفسار مش طلب تقسيط نهائي ومش معناه موافقة البنك.</small>
        </form>
      </section>

      <section className="finance-faq-section finance-section">
        <div className="finance-faq-heading" data-finance-reveal>
          <span className="finance-section-kicker">05 / أسئلة مهمة</span>
          <h2>كل اللي محتاج<br /><span>تعرفه قبل ما تبدأ.</span></h2>
        </div>
        <div className="finance-faq-list" data-finance-reveal>
          {faqs.map((faq, index) => (
            <details className="finance-faq-item" key={faq.question} open={index === 0}>
              <summary><span>{faq.question}</span><ChevronDown size={19} /></summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="finance-disclaimer" data-finance-reveal>
        <div><CircleHelp size={21} /><b>خلي بالك من التفاصيل</b></div>
        <p>التقسيط خاضع لموافقة البنك مصدر البطاقة، وحد الائتمان المتاح، وشروط العرض الساري. الفائدة والمصاريف الإدارية ومدة التقسيط — إن وجدت — بتختلف حسب البنك والبطاقة والمنتج. اتأكد من إجمالي المبلغ المستحق وكل الرسوم قبل الموافقة النهائية.</p>
      </section>

      <section className="finance-final-cta" data-finance-reveal>
        <div className="finance-final-glow" aria-hidden="true" />
        <span>YOUR NEXT MOVE STARTS HERE</span>
        <h2>جاهز تقرّب<br /><em>للجهاز اللي نفسك فيه؟</em></h2>
        <p>اختار جهازك، واسأل بوكس عن التقسيط المتاح على فيزا المشتريات.</p>
        <div><a href="/products">اختار جهازك <ArrowLeft size={17} /></a><a href="#finance-inquiry">اسأل عن التقسيط <MessageCircle size={17} /></a></div>
      </section>
    </main>
  )
}
