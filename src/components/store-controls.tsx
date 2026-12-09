'use client';

import Link from 'next/link';

interface StoreControlsProps {
  english: boolean;
  light: boolean;
  onLanguageChange: () => void;
  onThemeChange: () => void;
}

export function StoreControls({ english, light, onLanguageChange, onThemeChange }: StoreControlsProps) {

  return (
    <div className="header-controls" aria-label={english ? 'Display settings' : 'إعدادات العرض'}>
      <Link className="account-header-link" href="/account">حسابي</Link>
      <button className="letter-control" type="button" onClick={onLanguageChange} aria-label={english ? 'Switch to Arabic' : 'Switch to English'}>
        {english ? 'E' : 'ع'}
      </button>
      <button className="theme-control" type="button" onClick={onThemeChange} aria-label={light ? 'Dark theme' : 'Light theme'}>
        <span aria-hidden="true" className="theme-dot" />
      </button>
    </div>
  );
}
