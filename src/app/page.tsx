'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { StoreControls } from '@/components/store-controls';

const products = [
  { name: 'أسود', englishName: 'Black', image: '/images/iphone-official/iphone-18-pro-max-black-finish.png' },
  { name: 'فضي', englishName: 'Silver', image: '/images/iphone-official/iphone-18-pro-max-silver-finish.png' },
  { name: 'جليدي', englishName: 'Glacier', image: '/images/iphone-official/iphone-18-pro-max-glacier-finish.png' },
  { name: 'برغندي', englishName: 'Burgundy', image: '/images/iphone-official/iphone-18-pro-max-burgundy-finish.png' },
];

export default function HomePage() {
  const [english, setEnglish] = useState(false);
  const [light, setLight] = useState(false);
  const copy = english ? {
    navLabel: 'Main navigation', devices: 'Devices', service: 'Service', contact: 'Contact',
    heroTitle: <>Your choice<br />starts here.</>, heroDescription: 'Explore iPhone devices and find the one that suits you.', explore: 'Explore devices',
    collection: 'Collection', collectionTitle: <>Made to be<br className="mobile-break" /> discovered.</>,
    photoNote: 'Official product photos.', priceNote: 'Price and availability are set by the store.',
    serviceLabel: 'Service', serviceIntro: 'Care for your devices', serviceTitle: <>Clear service.<br />Care in every detail.</>,
    serviceNote: 'Service details are provided by the store.', footerNote: 'Contact information is provided by the store.',
    logoAria: 'Boox Store home', heroAlt: 'iPhone 18 Pro Max in black', model: 'iPhone 18 Pro Max', collectionStatus: 'Current collection',
  } : {
    navLabel: 'التنقل الرئيسي', devices: 'الأجهزة', service: 'الصيانة', contact: 'تواصل معنا',
    heroTitle: <>اختيارك<br />يبدأ من هنا.</>, heroDescription: 'اكتشف أجهزة iPhone، واختر ما يناسبك من المجموعة.', explore: 'استكشف الأجهزة',
    collection: 'المجموعة', collectionTitle: <>أجهزة تستحق<br className="mobile-break" /> أن تُكتشف.</>,
    photoNote: 'صور رسمية للأجهزة.', priceNote: 'السعر والتوفر يحددهما المتجر.',
    serviceLabel: 'الخدمة', serviceIntro: 'عناية تستحقها أجهزتك', serviceTitle: <>خدمة واضحة.<br />اهتمام بالتفاصيل.</>,
    serviceNote: 'تفاصيل الخدمة يحددها المتجر.', footerNote: 'معلومات التواصل يحددها المتجر.',
    logoAria: 'الصفحة الرئيسية لبوكس ستور', heroAlt: 'iPhone 18 Pro Max باللون الأسود', model: 'iPhone 18 Pro Max', collectionStatus: 'المجموعة الحالية',
  };

  function toggleLanguage() {
    const next = !english;
    setEnglish(next);
    document.documentElement.lang = next ? 'en' : 'ar';
    document.documentElement.dir = next ? 'ltr' : 'rtl';
  }

  function toggleTheme() {
    const next = !light;
    setLight(next);
    document.documentElement.dataset.theme = next ? 'light' : 'dark';
    document.documentElement.style.colorScheme = next ? 'light' : 'dark';
  }

  return (
    <main>
      <header className="site-header">
        <Link href="#home" className="wordmark" aria-label={copy.logoAria}>
          <Image src="/boox-store-logo-neon.png" alt="Boox Store" width={88} height={42} priority /><span>BOOX <small>STORE</small></span>
        </Link>
        <nav className="desktop-nav" aria-label={copy.navLabel}>
          <a href="#devices">{copy.devices}</a><a href="#service">{copy.service}</a><a href="#contact">{copy.contact}</a>
        </nav>
        <StoreControls english={english} light={light} onLanguageChange={toggleLanguage} onThemeChange={toggleTheme} />
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <p className="hero-kicker">{english ? 'King of Apples' : 'ملك التفاح'}</p>
          <h1>{copy.heroTitle}</h1>
          <p className="hero-description">{copy.heroDescription}</p>
          <a className="button button-light" href="#devices">{copy.explore} <span aria-hidden="true">←</span></a>
        </div>
        <div className="hero-stage" aria-label={copy.model}>
          <div className="hero-disc" />
          <Image className="hero-phone" src="/images/iphone-official/iphone-18-pro-max-black-finish.png" alt={copy.heroAlt} width={960} height={960} priority sizes="(max-width: 760px) 85vw, 48vw" />
          <div className="hero-caption"><span>iPhone</span><strong>18 Pro Max</strong></div>
        </div>
        <div className="hero-index" aria-hidden="true">01 <i /> 04</div>
      </section>

      <section className="collection section-wrap" id="devices">
        <div className="section-heading">
          <div><p className="section-kicker">{copy.collection}</p><h2>{copy.collectionTitle}</h2></div>
          <p>{copy.photoNote}<br />{copy.priceNote}</p>
        </div>
        <div className="product-grid">
          {products.map((product, index) => (
            <article className={`product-card product-card-${index + 1}`} key={product.name}>
              <div className="product-image-wrap">
                <Image src={product.image} alt={`${copy.model} — ${english ? product.englishName : product.name}`} width={700} height={700} sizes="(max-width: 700px) 45vw, 25vw" />
                <span className="product-index">0{index + 1}</span>
              </div>
              <div className="product-meta"><div><span>{copy.model}</span><h3>{english ? product.englishName : product.name}</h3></div></div>
            </article>
          ))}
        </div>
        <div className="collection-foot"><span>01 — 04</span><span className="foot-rule" /><span>{copy.collectionStatus}</span></div>
      </section>

      <section className="service-band" id="service">
        <div className="service-number">02 <span>/</span> {copy.serviceLabel}</div>
        <div><p className="section-kicker">{copy.serviceIntro}</p><h2>{copy.serviceTitle}</h2></div>
        <p className="service-note">{copy.serviceNote}</p>
      </section>

      <footer id="contact" className="site-footer">
        <div className="footer-brand"><Image className="footer-logo" src="/boox-store-logo-neon.png" alt="Boox Store" width={64} height={42} /><div><strong>{english ? 'King of Apples' : 'ملك التفاح'}</strong><span>BOOX STORE</span></div></div>
        <p>{copy.footerNote}</p>
        <small>© Boox Store</small>
      </footer>
    </main>
  );
}
