import { SupportChat } from '@/components/support/SupportChat';

export const metadata = { title: 'الدعم — Boox Store' };

export default function SupportPage() {
  return <main className="page-container narrow-page"><h1>خدمة العملاء</h1><p>أرسل استفسارك لفريق بوكس ستور.</p><SupportChat mode="page" /></main>;
}
