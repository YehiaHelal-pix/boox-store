import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'إدارة بوكس ستور',
  description: 'لوحة إدارة بوكس ستور',
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Alexandria:wght@800;900&family=IBM+Plex+Sans+Arabic:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
