'use client'

import { Check, Copy, Share2 } from 'lucide-react'
import { useState } from 'react'
import { useToastStore } from '@/components/ui/Toast'

export default function ShareButton({ title, text }: { title: string; text?: string }) {
  const [copied, setCopied] = useState(false)
  const [sharing, setSharing] = useState(false)
  const addToast = useToastStore((state) => state.addToast)

  const copyLink = async (url: string) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url)
    } else {
      const field = document.createElement('textarea')
      field.value = url
      field.setAttribute('readonly', '')
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      field.select()
      const success = document.execCommand('copy')
      field.remove()
      if (!success) throw new Error('copy_failed')
    }
    setCopied(true)
    addToast('لينك المنتج اتنسخ، ابعته للي تحبه', 'success')
    window.setTimeout(() => setCopied(false), 2200)
  }

  const handleShare = async () => {
    if (sharing) return
    setSharing(true)
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title, text: text || 'شوف المنتج ده من بوكس ستور', url })
        addToast('تم فتح المشاركة', 'success')
      } else {
        await copyLink(url)
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      try {
        await copyLink(url)
      } catch {
        addToast('مش قادر أنسخ الرابط من المتصفح ده', 'error')
      }
    } finally {
      setSharing(false)
    }
  }

  return (
    <button type="button" onClick={handleShare} disabled={sharing} aria-label="مشاركة رابط المنتج" className="boox-product-share">
      {copied ? <Check size={17} /> : <Share2 size={17} />}
      <span>{copied ? 'اتنسخ' : 'مشاركة'}</span>
      <Copy size={13} className="boox-product-share-copy" aria-hidden="true" />
    </button>
  )
}
