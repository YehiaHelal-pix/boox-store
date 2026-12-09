import type { Metadata } from 'next';
import { SupportChat } from '@/components/support/SupportChat';
import './globals.css';

export const metadata: Metadata = {
  title: 'Boox Store — ملك التفاح',
  description: 'اكتشف أجهزة iPhone وخدمات بوكس ستور.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" data-theme="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@800;900&family=IBM+Plex+Sans+Arabic:wght@400;500;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}<SupportChat /></body>
    </html>
  );
}
