import type { Metadata } from 'next'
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
    <main className="min-h-screen bg-[#050507] px-4 py-10">
      <SupportChat productName={productName} />
    </main>
  )
}
