'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { StoreControls } from '@/components/store-controls';

export function StorePageShell({ children }: { children: ReactNode }) {
  const [english, setEnglish] = useState(false);
  const [light, setLight] = useState(false);
  function language() { const next = !english; setEnglish(next); document.documentElement.lang = next ? 'en' : 'ar'; document.documentElement.dir = next ? 'ltr' : 'rtl'; }
  function theme() { const next = !light; setLight(next); document.documentElement.dataset.theme = next ? 'light' : 'dark'; document.documentElement.style.colorScheme = next ? 'light' : 'dark'; }
  return <><header className="site-header"><Link className="wordmark" href="/">BOOX <small>STORE</small></Link><nav className="desktop-nav"><Link href="/products">{english ? 'Devices' : 'الأجهزة'}</Link><Link href="/services">{english ? 'Services' : 'طلباتك'}</Link><Link href="/orders/track">{english ? 'Track' : 'متابعة طلب'}</Link></nav><StoreControls english={english} light={light} onLanguageChange={language} onThemeChange={theme} /></header>{children}</>;
}
