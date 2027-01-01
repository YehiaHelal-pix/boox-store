import type { Metadata } from 'next'
import SupportTopics from '@/components/support/SupportTopics'
import SupportIntro from '@/components/support/SupportIntro'
import SupportChat from '@/components/support/SupportChat'

export const metadata: Metadata = {
  title: 'خدمة العملاء | بوكس ستور',
  description: 'خدمة عملاء بوكس ستور — اسأل مساعد بوكس عن الأسعار والتوفر وحالة طلبك، ورد فوري من المتجر.',
  alternates: {
    canonical: '/support',
    languages: { ar: '/support', en: '/support' },
  },
  openGraph: {
    title: 'خدمة العملاء | بوكس ستور',
    description: 'خدمة عملاء بوكس ستور — اسأل مساعد بوكس عن الأسعار والتوفر وحالة طلبك، ورد فوري من المتجر.',
    url: 'https://booxstore.dev/support',
  },
}

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>
}) {
  const params = await searchParams
  const productName = params.product?.trim() ? params.product.trim() : null

  return (
    <div className="boox-support-page">
      <SupportIntro />
      <div className="care-workspace">
        <section id="care-chat" className="care-chat-panel" aria-label="Boox Store chat">
          <SupportChat productName={productName} />
        </section>
        <SupportTopics />
      </div>
    </div>
  )
}
