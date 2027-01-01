'use client'

import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle, Check, CheckCircle2, Eye, EyeOff, LoaderCircle,
  PanelsTopLeft, RefreshCw, Save, Sparkles
} from 'lucide-react'
import type { HomepageSection } from '@/types/database'

type EditableSection = Pick<HomepageSection, 'title_ar' | 'subtitle_ar' | 'display_order' | 'is_active'>
type Notice = { type: 'success' | 'error'; message: string }

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
      ? data.error
      : 'تعذر إكمال العملية.'
    throw new Error(message)
  }
  return data as T
}

export default function AdminHomepagePage() {
  const [sections, setSections] = useState<HomepageSection[]>([])
  const [loading, setLoading] = useState(true)
  const [savingIds, setSavingIds] = useState<string[]>([])
  const [dirtyIds, setDirtyIds] = useState<string[]>([])
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [notice, setNotice] = useState<Notice | null>(null)

  const loadSections = useCallback(async () => {
    setLoading(true)
    setNotice(null)
    try {
      const response = await fetch('/api/admin/homepage', { cache: 'no-store' })
      const data = await readResponse<HomepageSection[]>(response)
      if (!Array.isArray(data)) throw new Error('استجابة أقسام الصفحة الرئيسية غير صالحة.')
      setSections(data)
      setDirtyIds([])
      setSavedIds([])
    } catch (cause) {
      setNotice({ type: 'error', message: cause instanceof Error ? cause.message : 'تعذر تحميل أقسام الصفحة الرئيسية.' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadSections() }, [loadSections])

  function updateSection(id: string, patch: Partial<EditableSection>) {
    setSections(current => current.map(section => section.id === id ? { ...section, ...patch } : section))
    setDirtyIds(current => current.includes(id) ? current : [...current, id])
    setSavedIds(current => current.filter(savedId => savedId !== id))
    setNotice(null)
  }

  async function saveSection(section: HomepageSection) {
    setSavingIds(current => [...current.filter(id => id !== section.id), section.id])
    setNotice(null)
    const payload: EditableSection = {
      title_ar: section.title_ar?.trim() || null,
      subtitle_ar: section.subtitle_ar?.trim() || null,
      display_order: Number.isSafeInteger(section.display_order) && Number(section.display_order) >= 0 ? Number(section.display_order) : 0,
      is_active: section.is_active !== false,
    }
    try {
      const response = await fetch('/api/admin/homepage', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: section.id, ...payload }),
      })
      const saved = await readResponse<HomepageSection>(response)
      setSections(current => current.map(item => item.id === section.id ? saved : item))
      setDirtyIds(current => current.filter(id => id !== section.id))
      setSavedIds(current => [...current.filter(id => id !== section.id), section.id])
      setNotice({ type: 'success', message: `تم حفظ قسم «${section.section_key}» بنجاح.` })
    } catch (cause) {
      setNotice({ type: 'error', message: cause instanceof Error ? cause.message : 'تعذر حفظ التغييرات.' })
    } finally {
      setSavingIds(current => current.filter(id => id !== section.id))
    }
  }

  const activeCount = sections.filter(section => section.is_active !== false).length

  return (
    <div className="space-y-6" dir="rtl">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/15 bg-violet-300/[0.06] px-3 py-1.5 text-[10px] font-bold text-violet-200"><PanelsTopLeft size={13} /> تخصيص واجهة المتجر</div>
          <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">محتوى الصفحة الرئيسية</h2>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-500 sm:text-sm">تحكم في عناوين أقسام المتجر وترتيب ظهورها وإتاحتها للعملاء. لا تُنشر التغييرات قبل حفظها صراحةً.</p>
        </div>
        <button type="button" onClick={() => void loadSections()} disabled={loading || savingIds.length > 0} className="inline-flex h-11 items-center gap-2 self-start rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50 xl:self-auto"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> تحديث الأقسام</button>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.07] bg-[#0d131e]/80 p-4"><p className="text-[10px] font-bold text-slate-500">إجمالي الأقسام</p><strong className="mt-2 block text-2xl font-black text-white tabular-nums">{sections.length}</strong></div>
        <div className="rounded-2xl border border-emerald-300/10 bg-emerald-300/[0.035] p-4"><p className="text-[10px] font-bold text-slate-500">أقسام مفعّلة</p><strong className="mt-2 block text-2xl font-black text-white tabular-nums">{activeCount}</strong></div>
        <div className="rounded-2xl border border-amber-300/10 bg-amber-300/[0.035] p-4"><p className="text-[10px] font-bold text-slate-500">تغييرات غير محفوظة</p><strong className="mt-2 block text-2xl font-black text-white tabular-nums">{dirtyIds.length}</strong></div>
      </section>

      {notice && <div role={notice.type === 'error' ? 'alert' : 'status'} className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs ${notice.type === 'success' ? 'border-emerald-300/15 bg-emerald-300/[0.05] text-emerald-200' : 'border-rose-300/15 bg-rose-300/[0.055] text-rose-200'}`}>{notice.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{notice.message}</div>}

      {loading ? <div className="rounded-2xl border border-white/[0.07] bg-[#0d131e]/80 px-6 py-20 text-center text-xs text-slate-500"><LoaderCircle size={18} className="mx-auto mb-3 animate-spin" />جارٍ تحميل إعدادات الواجهة...</div>
      : sections.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 bg-[#0d131e]/50 px-6 py-20 text-center"><PanelsTopLeft size={26} className="mx-auto mb-3 text-slate-700" /><p className="text-sm font-bold text-slate-300">لا توجد أقسام لإدارتها</p></div>
      : <div className="space-y-3">
        {sections.map(section => {
          const dirty = dirtyIds.includes(section.id)
          const saved = savedIds.includes(section.id) && !dirty
          const saving = savingIds.includes(section.id)
          return <motion.section key={section.id} layout className="rounded-2xl border border-white/[0.075] bg-[#0d131e]/80 p-4 sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-300/10 bg-cyan-300/[0.06] text-cyan-200"><PanelsTopLeft size={17} /></span><div><h3 className="text-sm font-extrabold text-white">{section.section_key}</h3><p className="mt-1 text-[9px] text-slate-600">معرّف القسم · ترتيب الظهور {section.display_order ?? 0}</p></div></div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[10px] font-bold text-slate-300"><input type="checkbox" checked={section.is_active !== false} disabled={saving} onChange={event => updateSection(section.id, { is_active: event.target.checked })} className="h-3.5 w-3.5 accent-cyan-300" />{section.is_active !== false ? <><Eye size={13} className="text-emerald-200" /> ظاهر للعملاء</> : <><EyeOff size={13} className="text-slate-500" /> مخفي</>}</label>
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_120px]">
                  <label className="space-y-2 text-[10px] font-bold text-slate-500">العنوان الرئيسي<input maxLength={120} value={section.title_ar ?? ''} disabled={saving} onChange={event => updateSection(section.id, { title_ar: event.target.value })} placeholder="عنوان القسم" className="h-11 w-full rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 text-xs text-white outline-none focus:border-cyan-300/25" /></label>
                  <label className="space-y-2 text-[10px] font-bold text-slate-500">العنوان الفرعي<input maxLength={180} value={section.subtitle_ar ?? ''} disabled={saving} onChange={event => updateSection(section.id, { subtitle_ar: event.target.value })} placeholder="وصف مختصر للقسم" className="h-11 w-full rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 text-xs text-white outline-none focus:border-cyan-300/25" /></label>
                  <label className="space-y-2 text-[10px] font-bold text-slate-500">ترتيب العرض<input type="number" min="0" step="1" value={section.display_order ?? 0} disabled={saving} onChange={event => updateSection(section.id, { display_order: Number(event.target.value) })} className="h-11 w-full rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 text-xs text-white outline-none focus:border-cyan-300/25" /></label>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-white/[0.055] pt-3 xl:w-40 xl:flex-col xl:items-stretch xl:border-0 xl:pt-0">
                <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${dirty ? 'text-amber-200' : saved ? 'text-emerald-200' : 'text-slate-600'}`}>{dirty ? <><Sparkles size={12} /> تغييرات غير محفوظة</> : saved ? <><Check size={12} /> تم الحفظ</> : 'لا توجد تغييرات'}</span>
                <button type="button" disabled={!dirty || saving} onClick={() => void saveSection(section)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 text-[10px] font-black text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-35">{saving ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />}{saving ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}</button>
              </div>
            </div>
          </motion.section>
        })}
      </div>}
    </div>
  )
}
