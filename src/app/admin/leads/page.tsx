'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  Clock3, MessageSquareText, Phone, RefreshCw, Search, UserRound,
  Wallet, LoaderCircle, ArrowUpLeft
} from 'lucide-react'
import type { Lead } from '@/types/database'

type LeadStatus = NonNullable<Lead['status']>
type LeadPageResponse = { items: Lead[]; total: number; page: number; pageSize: number; totalPages: number }

const PAGE_SIZE = 20
const STATUS_OPTIONS: Array<{ value: LeadStatus | 'all'; label: string; tone: string }> = [
  { value: 'all', label: 'كل الحالات', tone: 'text-slate-300' },
  { value: 'new', label: 'جديد', tone: 'text-sky-200' },
  { value: 'contacted', label: 'تم التواصل', tone: 'text-violet-200' },
  { value: 'follow_up', label: 'متابعة', tone: 'text-amber-200' },
  { value: 'deal_done', label: 'تم البيع', tone: 'text-emerald-200' },
  { value: 'no_deal', label: 'لم يتم الاتفاق', tone: 'text-slate-400' },
]

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'تاريخ غير متاح' : new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function getPhoneLinks(phone: string | null) {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 8 || digits.length > 15) return null
  let whatsapp = digits
  if (whatsapp.startsWith('00')) whatsapp = whatsapp.slice(2)
  else if (whatsapp.startsWith('0')) whatsapp = `20${whatsapp.slice(1)}`
  else if (whatsapp.length === 10 && whatsapp.startsWith('1')) whatsapp = `20${whatsapp}`
  return { tel: `tel:+${digits}`, whatsapp: `https://wa.me/${whatsapp}` }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
      ? data.error
      : 'تعذر إكمال العملية.'
    throw new Error(message)
  }
  return data as T
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState<LeadStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => { setDebouncedSearch(search.trim()) }, 300)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => { setPage(1) }, [debouncedSearch, status])

  const loadLeads = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
      if (debouncedSearch) params.set('q', debouncedSearch)
      if (status !== 'all') params.set('status', status)
      const response = await fetch(`/api/admin/leads?${params.toString()}`, { cache: 'no-store', signal })
      const data = await parseResponse<LeadPageResponse>(response)
      if (!Array.isArray(data.items) || !Number.isFinite(data.total) || !Number.isFinite(data.totalPages)) {
        throw new Error('استجابة العملاء غير صالحة.')
      }
      setLeads(data.items)
      setTotal(data.total)
      setTotalPages(data.totalPages)
      if (data.page !== page) setPage(data.page)
    } catch (cause) {
      if (cause instanceof Error && cause.name === 'AbortError') return
      setError(cause instanceof Error ? cause.message : 'تعذر تحميل استفسارات العملاء.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [debouncedSearch, page, status])

  useEffect(() => {
    const controller = new AbortController()
    void loadLeads(controller.signal)
    return () => controller.abort()
  }, [loadLeads])

  async function updateStatus(id: string, nextStatus: LeadStatus) {
    setSavingId(id)
    setError('')
    setNotice('')
    try {
      const response = await fetch(`/api/admin/leads/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      await parseResponse<Lead>(response)
      setLeads(current => current.map(lead => lead.id === id ? { ...lead, status: nextStatus } : lead))
      setNotice('تم تحديث حالة الاستفسار.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر تحديث الحالة.')
    } finally {
      setSavingId(null)
    }
  }

  const statusCounts = useMemo(() => ({
    new: leads.filter(lead => (lead.status ?? 'new') === 'new').length,
    follow: leads.filter(lead => lead.status === 'follow_up').length,
    completed: leads.filter(lead => lead.status === 'deal_done').length,
  }), [leads])

  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const rangeEnd = Math.min(total, page * PAGE_SIZE)

  return (
    <div className="space-y-6" dir="rtl">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/15 bg-violet-300/[0.06] px-3 py-1.5 text-[10px] font-bold text-violet-200"><MessageSquareText size={13} /> علاقات العملاء</div>
          <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">الطلبات والاستفسارات</h2>
          <p className="mt-2 text-xs leading-6 text-slate-500 sm:text-sm">تابع تواصل العملاء، راجع تفاصيل الاستفسار، وحدّث مرحلة المتابعة من مكان واحد.</p>
        </div>
        <button type="button" onClick={() => void loadLeads()} disabled={loading} className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50 xl:self-auto"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> تحديث القائمة</button>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.07] bg-[#0d131e]/80 p-4"><p className="text-[10px] font-bold text-slate-500">جديدة في الصفحة الحالية</p><strong className="mt-2 block text-2xl font-black text-white tabular-nums">{statusCounts.new}</strong></div>
        <div className="rounded-2xl border border-amber-300/10 bg-amber-300/[0.035] p-4"><p className="text-[10px] font-bold text-slate-500">تحتاج متابعة في الصفحة</p><strong className="mt-2 block text-2xl font-black text-white tabular-nums">{statusCounts.follow}</strong></div>
        <div className="rounded-2xl border border-emerald-300/10 bg-emerald-300/[0.035] p-4"><p className="text-[10px] font-bold text-slate-500">تم البيع في الصفحة</p><strong className="mt-2 block text-2xl font-black text-white tabular-nums">{statusCounts.completed}</strong></div>
      </section>

      <section className="rounded-2xl border border-white/[0.075] bg-[#0d131e]/80 p-3 sm:p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <label className="relative block"><Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-600" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث بالاسم أو الهاتف أو المنتج أو الرسالة..." aria-label="البحث في الاستفسارات" className="h-11 w-full rounded-xl border border-white/[0.07] bg-white/[0.025] pr-10 pl-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/25" /></label>
          <label className="relative block"><span className="sr-only">تصفية حسب الحالة</span><select value={status} onChange={event => setStatus(event.target.value as LeadStatus | 'all')} className="h-11 w-full appearance-none rounded-xl border border-white/[0.07] bg-[#131c29] px-3 pr-4 text-xs font-semibold text-slate-200 outline-none focus:border-cyan-300/25">{STATUS_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /></label>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 text-[10px] text-slate-600"><span>نتائج قاعدة البيانات · {total.toLocaleString('ar-EG')} استفسار</span><span>بحث مباشر بعد التوقف عن الكتابة</span></div>
      </section>

      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-300/15 bg-rose-300/[0.055] px-4 py-3 text-xs text-rose-200"><AlertCircle size={16} />{error}</div>}
      {notice && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-300/15 bg-emerald-300/[0.05] px-4 py-3 text-xs text-emerald-200"><CheckCircle2 size={16} />{notice}</div>}

      <section className="space-y-3">
        {loading && leads.length === 0 ? <div className="rounded-2xl border border-white/[0.07] bg-[#0d131e]/80 px-6 py-20 text-center text-xs text-slate-500"><LoaderCircle size={18} className="mx-auto mb-3 animate-spin" />جارٍ تحميل سجل العملاء...</div>
        : !loading && leads.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 bg-[#0d131e]/50 px-6 py-20 text-center"><MessageSquareText size={26} className="mx-auto mb-3 text-slate-700" /><p className="text-sm font-bold text-slate-300">لا توجد استفسارات مطابقة</p><p className="mt-2 text-xs text-slate-600">جرّب تغيير كلمات البحث أو حالة الطلب.</p></div>
        : leads.map(lead => {
          const links = getPhoneLinks(lead.customer_phone)
          const currentStatus = STATUS_OPTIONS.find(option => option.value === (lead.status ?? 'new')) ?? STATUS_OPTIONS[1]
          return <motion.article key={lead.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .18 }} className="rounded-2xl border border-white/[0.075] bg-[#0d131e]/80 p-4 sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-300/10 bg-cyan-300/[0.06] text-cyan-200"><UserRound size={17} /></span><div className="min-w-0"><h3 className="truncate text-sm font-extrabold text-white">{lead.customer_name || 'عميل غير مسجل'}</h3><p className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-600"><Clock3 size={12} />{formatDate(lead.created_at)}</p></div></div>
                  <span className={`rounded-full border px-3 py-1.5 text-[10px] font-bold ${currentStatus.tone} border-current/15 bg-white/[0.025]`}>{currentStatus.label}</span>
                </div>
                <div className="mt-4 rounded-xl border border-white/[0.05] bg-white/[0.018] p-4">
                  <p className="whitespace-pre-wrap break-words text-xs leading-7 text-slate-300">{lead.customer_message || 'لم يكتب العميل رسالة.'}</p>
                  {lead.product_name && <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.055] pt-3 text-[10px]"><span className="text-slate-600">المنتج محل الاستفسار</span><span className="font-bold text-cyan-200">{lead.product_name}</span></div>}
                </div>
                {lead.customer_phone && <p className="mt-3 text-[10px] text-slate-600" dir="ltr">{lead.customer_phone}</p>}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:w-56 xl:grid-cols-1">
                <div className="grid grid-cols-2 gap-2">
                  {links ? <><a href={links.tel} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] text-[11px] font-bold text-slate-300 transition hover:bg-white/[0.06]"><Phone size={14} /> اتصال</a><a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-emerald-300/15 bg-emerald-300/[0.055] text-[11px] font-bold text-emerald-200 transition hover:bg-emerald-300/10">WhatsApp</a></> : <div className="col-span-2 flex h-10 items-center justify-center rounded-xl border border-white/[0.05] text-[10px] text-slate-600">لا يوجد رقم صالح للتواصل</div>}
                </div>
                <label className="relative block"><span className="mb-1.5 block text-[10px] font-bold text-slate-500">مرحلة المتابعة</span><select value={lead.status ?? 'new'} disabled={savingId === lead.id} onChange={event => void updateStatus(lead.id, event.target.value as LeadStatus)} className="h-10 w-full appearance-none rounded-xl border border-white/[0.07] bg-[#131c29] px-3 pr-3 text-[11px] font-semibold text-slate-200 outline-none focus:border-cyan-300/25 disabled:opacity-50">{STATUS_OPTIONS.filter(option => option.value !== 'all').map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select><ChevronDown size={13} className="pointer-events-none absolute left-3 top-[2.45rem] text-slate-500" />{savingId === lead.id && <span className="mt-1 inline-flex items-center gap-1 text-[9px] text-cyan-200"><LoaderCircle size={11} className="animate-spin" /> جارٍ تحديث الحالة</span>}</label>
                <div className="hidden items-center gap-1.5 text-[9px] text-slate-700 xl:flex"><Wallet size={12} /> استفسار مسجل في المتجر</div>
              </div>
            </div>
          </motion.article>
        })}
      </section>

      <footer className="flex flex-col gap-3 rounded-2xl border border-white/[0.06] bg-[#0d131e]/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[10px] text-slate-600">عرض {rangeStart.toLocaleString('ar-EG')}–{rangeEnd.toLocaleString('ar-EG')} من {total.toLocaleString('ar-EG')}</p>
        <div className="flex items-center gap-2"><button type="button" onClick={() => setPage(current => Math.max(1, current - 1))} disabled={page <= 1 || loading} className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/[0.07] px-3 text-[10px] font-bold text-slate-400 transition hover:bg-white/[0.04] disabled:opacity-30"><ChevronRight size={14} /> السابق</button><span className="min-w-20 text-center text-[10px] font-bold text-slate-500">صفحة {page.toLocaleString('ar-EG')} / {totalPages.toLocaleString('ar-EG')}</span><button type="button" onClick={() => setPage(current => Math.min(totalPages, current + 1))} disabled={page >= totalPages || loading} className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/[0.07] px-3 text-[10px] font-bold text-slate-400 transition hover:bg-white/[0.04] disabled:opacity-30">التالي <ChevronLeft size={14} /></button></div>
      </footer>
    </div>
  )
}
