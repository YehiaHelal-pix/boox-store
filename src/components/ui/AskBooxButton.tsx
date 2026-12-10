'use client'

import { useCallback, useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { MessageCircle } from 'lucide-react'

interface AskBooxContext {
  productId?: string
  productName?: string
}

function supportHref(context?: AskBooxContext): string {
  if (!context?.productName?.trim()) return '/support'
  const params = new URLSearchParams({ product: context.productName.trim() })
  if (context.productId?.trim()) params.set('product_id', context.productId.trim())
  return '/support?' + params.toString()
}

/**
 * The site-wide entry point opens the real in-site support conversation.
 * It no longer collects a lead and immediately diverts the customer to
 * WhatsApp; every message now reaches the same thread used by the admin inbox.
 */
export function AskBooxFloating() {
  const router = useRouter()
  const pathname = usePathname()

  const openSupport = useCallback((context?: AskBooxContext) => {
    router.push(supportHref(context))
  }, [router])

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = event instanceof CustomEvent ? event.detail as AskBooxContext | undefined : undefined
      openSupport(detail)
    }
    window.addEventListener('open-ask-boox', handler)
    return () => window.removeEventListener('open-ask-boox', handler)
  }, [openSupport])

  if (pathname === '/support') return null

  return (
    <button
      type="button"
      onClick={() => openSupport()}
      className="fixed bottom-24 left-5 z-50 flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-[#F5F5F7] text-[#050507] shadow-xl transition-transform hover:-translate-y-1 active:scale-95 lg:bottom-8"
      aria-label="افتح محادثة خدمة عملاء بوكس ستور"
      title="خدمة عملاء بوكس ستور"
    >
      <MessageCircle size={25} strokeWidth={1.9} aria-hidden="true" />
    </button>
  )
}

export function AskBooxInline({ product }: { product: { id: string; name: string } }) {
  const router = useRouter()

  return (
    <button
      type="button"
      className="btn-ask-boox text-base py-3"
      onClick={() => router.push(supportHref({ productId: product.id, productName: product.name }))}
    >
      <MessageCircle size={19} aria-hidden="true" />
      اسأل بوكس
    </button>
  )
}
