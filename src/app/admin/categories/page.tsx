'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle, Check, CheckCircle2, ChevronDown, CircleHelp,
  FolderTree, Layers3, LoaderCircle, Pencil, Plus, RefreshCw,
  Search, Shapes, Trash2, X, Eye, EyeOff
} from 'lucide-react'
import type { Category } from '@/types/database'

type Notice = { type: 'success' | 'error'; message: string }
type CategoryForm = {
  name: string
  name_ar: string
  slug: string
  description: string
  is_active: boolean
}

const EMPTY_FORM: CategoryForm = {
  name: '',
  name_ar: '',
  slug: '',
  description: '',
  is_active: true,
}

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

function normalizeSlug(value: string) {
  return value.toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [formData, setFormData] = useState<CategoryForm>(EMPTY_FORM)
  const [search, setSearch] = useState('')
  const [visibility, setVisibility] = useState<'all' | 'active' | 'inactive'>('all')
  const [notice, setNotice] = useState<Notice | null>(null)

  const loadCategories = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    try {
      const response = await fetch('/api/categories', { cache: 'no-store', signal })
      const data = await readResponse<Category[]>(response)
      if (!Array.isArray(data)) throw new Error('استجابة التصنيفات غير صالحة.')
      setCategories(data)
    } catch (cause) {
      if (cause instanceof Error && cause.name === 'AbortError') return
      setNotice({ type: 'error', message: cause instanceof Error ? cause.message : 'تعذر تحميل التصنيفات.' })
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadCategories(controller.signal)
    return () => controller.abort()
  }, [loadCategories])

  const filteredCategories = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase()
    return categories.filter(category => {
      const matchesSearch = !needle || [
        category.name,
        category.name_ar ?? '',
        category.slug,
        category.description ?? '',
      ].some(value => value.toLocaleLowerCase().includes(needle))
      const matchesVisibility = visibility === 'all'
        || (visibility === 'active' && category.is_active)
        || (visibility === 'inactive' && !category.is_active)
      return matchesSearch && matchesVisibility
    })
  }, [categories, search, visibility])

  const activeCount = categories.filter(category => category.is_active).length
  const inactiveCount = categories.length - activeCount

  function openModal(category?: Category) {
    setEditingCategory(category ?? null)
    setFormData(category ? {
      name: category.name,
      name_ar: category.name_ar ?? '',
      slug: category.slug,
      description: category.description ?? '',
      is_active: category.is_active,
    } : EMPTY_FORM)
    setNotice(null)
    setModalOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = formData.name.trim()
    const nameAr = formData.name_ar.trim()
    const slug = normalizeSlug(formData.slug || formData.name)

    if (!name || name.length > 80) {
      setNotice({ type: 'error', message: 'اسم التصنيف مطلوب ويجب ألا يتجاوز 80 حرفاً.' })
      return
    }
    if (!nameAr || nameAr.length > 100) {
      setNotice({ type: 'error', message: 'الاسم العربي مطلوب ويجب ألا يتجاوز 100 حرف.' })
      return
    }
    if (!slug || slug.length > 100) {
      setNotice({ type: 'error', message: 'أدخل رابطاً صالحاً للتصنيف باستخدام الحروف الإنجليزية والأرقام والشرطة.' })
      return
    }

    setSaving(true)
    setNotice(null)
    try {
      const payload = {
        name,
        name_ar: nameAr,
        slug,
        description: formData.description.trim() || '',
        is_active: formData.is_active,
      }
      const response = await fetch(editingCategory ? `/api/categories/${editingCategory.id}` : '/api/categories', {
        method: editingCategory ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const saved = await readResponse<Category>(response)
      setCategories(current => editingCategory
        ? current.map(category => category.id === saved.id ? saved : category)
        : [saved, ...current])
      setModalOpen(false)
      setNotice({ type: 'success', message: editingCategory ? 'تم تحديث التصنيف بنجاح.' : 'تم إنشاء التصنيف بنجاح.' })
    } catch (cause) {
      setNotice({ type: 'error', message: cause instanceof Error ? cause.message : 'تعذر حفظ التصنيف.' })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(category: Category) {
    const confirmed = window.confirm(`حذف التصنيف «${category.name_ar || category.name}»؟ لن يسمح النظام بحذفه إذا كانت هناك منتجات مرتبطة به.`)
    if (!confirmed) return
    setDeletingId(category.id)
    setNotice(null)
    try {
      const response = await fetch(`/api/categories/${category.id}`, { method: 'DELETE' })
      await readResponse<{ success: boolean }>(response)
      setCategories(current => current.filter(item => item.id !== category.id))
      setNotice({ type: 'success', message: `تم حذف التصنيف «${category.name_ar || category.name}».` })
    } catch (cause) {
      setNotice({ type: 'error', message: cause instanceof Error ? cause.message : 'تعذر حذف التصنيف.' })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/15 bg-violet-300/[0.06] px-3 py-1.5 text-[10px] font-bold text-violet-200"><FolderTree size={13} /> بنية الكتالوج</div>
          <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">التصنيفات</h2>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-500 sm:text-sm">نظّم كتالوج المنتجات بأسماء واضحة وروابط ثابتة، وتحكم في ظهور كل تصنيف للعملاء.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void loadCategories()} disabled={loading} className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> تحديث</button>
          <button type="button" onClick={() => openModal()} className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-200"><Plus size={16} /> إنشاء تصنيف</button>
        </div>
      </header>

      {notice && <div role={notice.type === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-6 ${notice.type === 'success' ? 'border-emerald-300/15 bg-emerald-300/[0.055] text-emerald-200' : 'border-rose-300/15 bg-rose-300/[0.055] text-rose-200'}`}>{notice.type === 'success' ? <CheckCircle2 size={16} className="mt-1 shrink-0" /> : <AlertCircle size={16} className="mt-1 shrink-0" />}{notice.message}</div>}

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.07] bg-[#0d131e]/80 p-4"><div className="flex items-center gap-2 text-[11px] font-bold text-slate-500"><Shapes size={15} className="text-cyan-200" /> إجمالي التصنيفات</div><strong className="mt-3 block text-2xl font-black text-white tabular-nums">{categories.length}</strong></div>
        <div className="rounded-2xl border border-emerald-300/10 bg-emerald-300/[0.035] p-4"><div className="flex items-center gap-2 text-[11px] font-bold text-slate-500"><Eye size={15} className="text-emerald-200" /> نشط</div><strong className="mt-3 block text-2xl font-black text-white tabular-nums">{activeCount}</strong></div>
        <div className="rounded-2xl border border-white/[0.07] bg-[#0d131e]/80 p-4"><div className="flex items-center gap-2 text-[11px] font-bold text-slate-500"><EyeOff size={15} className="text-slate-500" /> مخفي</div><strong className="mt-3 block text-2xl font-black text-white tabular-nums">{inactiveCount}</strong></div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/[0.075] bg-[#0d131e]/80">
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:items-center">
          <label className="relative min-w-0 flex-1"><Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-600" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث بالاسم العربي أو الإنجليزي أو الرابط..." className="h-10 w-full rounded-xl border border-white/[0.07] bg-white/[0.025] pr-10 pl-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/25" /></label>
          <div className="flex rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">{([['all', 'الكل'], ['active', 'نشط'], ['inactive', 'مخفي']] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setVisibility(value)} className={`rounded-lg px-3 py-2 text-[10px] font-bold transition ${visibility === value ? 'bg-white/[0.09] text-white' : 'text-slate-500 hover:text-slate-300'}`}>{label}</button>)}</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-right">
            <thead><tr className="border-b border-white/[0.06] bg-white/[0.018] text-[10px] font-extrabold text-slate-600"><th className="px-5 py-4">التصنيف</th><th className="px-5 py-4">الرابط</th><th className="px-5 py-4">الوصف</th><th className="px-5 py-4">الحالة</th><th className="px-5 py-4 text-left">إجراءات</th></tr></thead>
            <tbody className="divide-y divide-white/[0.045]">
              {loading ? <tr><td colSpan={5} className="px-5 py-16 text-center text-xs text-slate-500"><LoaderCircle size={18} className="mx-auto mb-3 animate-spin" />جارٍ تحميل التصنيفات...</td></tr>
              : filteredCategories.length === 0 ? <tr><td colSpan={5} className="px-5 py-16 text-center"><CircleHelp size={23} className="mx-auto mb-3 text-slate-700" /><p className="text-xs font-bold text-slate-300">{categories.length ? 'لا توجد نتائج مطابقة.' : 'لم تتم إضافة تصنيفات بعد.'}</p><p className="mt-1 text-[10px] text-slate-600">أنشئ تصنيفاً لتنظيم المنتجات داخل المتجر.</p></td></tr>
              : filteredCategories.map(category => <tr key={category.id} className="transition hover:bg-white/[0.018]">
                <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-300/10 bg-violet-300/[0.055] text-violet-200"><Layers3 size={17} /></span><div><p className="text-xs font-bold text-slate-200">{category.name_ar || category.name}</p><p className="mt-1 text-[10px] text-slate-600">{category.name}</p></div></div></td>
                <td className="px-5 py-4"><code dir="ltr" className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5 py-1.5 text-[10px] text-slate-400">{category.slug}</code></td>
                <td className="max-w-[260px] px-5 py-4 text-[10px] leading-5 text-slate-500"><span className="line-clamp-2">{category.description || 'لا يوجد وصف'}</span></td>
                <td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 text-[10px] font-bold ${category.is_active ? 'text-emerald-200' : 'text-slate-500'}`}><span className={`h-1.5 w-1.5 rounded-full ${category.is_active ? 'bg-emerald-400' : 'bg-slate-600'}`} />{category.is_active ? 'نشط' : 'مخفي'}</span></td>
                <td className="px-5 py-4"><div className="flex items-center justify-end gap-1.5"><button type="button" onClick={() => openModal(category)} aria-label={`تعديل ${category.name_ar || category.name}`} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.07] text-slate-400 transition hover:border-cyan-300/20 hover:bg-cyan-300/[0.07] hover:text-cyan-200"><Pencil size={15} /></button><button type="button" disabled={deletingId === category.id} onClick={() => void handleDelete(category)} aria-label={`حذف ${category.name_ar || category.name}`} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.07] text-slate-500 transition hover:border-rose-300/20 hover:bg-rose-300/[0.07] hover:text-rose-200 disabled:opacity-40">{deletingId === category.id ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={15} />}</button></div></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <div className="border-t border-white/[0.05] px-5 py-3 text-[10px] text-slate-600">عرض {filteredCategories.length} من {categories.length} تصنيف</div>
      </section>

      <AnimatePresence>
        {modalOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-3 sm:p-6">
          <motion.button type="button" aria-label="إغلاق النافذة" onClick={() => !saving && setModalOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-sm" />
          <motion.section role="dialog" aria-modal="true" aria-labelledby="category-editor-title" initial={{ opacity: 0, y: 12, scale: .985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: .99 }} className="relative my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#101722] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4 sm:px-6"><div><p className="text-[9px] font-bold tracking-[.15em] text-violet-200/70">CATEGORY CONFIGURATION</p><h3 id="category-editor-title" className="mt-1 text-lg font-black text-white">{editingCategory ? 'تعديل التصنيف' : 'إنشاء تصنيف جديد'}</h3></div><button type="button" onClick={() => !saving && setModalOpen(false)} disabled={saving} aria-label="إغلاق" className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-slate-500 hover:text-white"><X size={17} /></button></div>
            <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-xs font-bold text-slate-400">الاسم الإنجليزي<input required maxLength={80} value={formData.name} onChange={event => setFormData(current => ({ ...current, name: event.target.value, slug: editingCategory ? current.slug : normalizeSlug(event.target.value) }))} placeholder="iPhone" dir="ltr" className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-cyan-300/30" /></label>
                <label className="space-y-2 text-xs font-bold text-slate-400">الاسم العربي<input required maxLength={100} value={formData.name_ar} onChange={event => setFormData(current => ({ ...current, name_ar: event.target.value }))} placeholder="آيفون" className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-cyan-300/30" /></label>
              </div>
              <label className="block space-y-2 text-xs font-bold text-slate-400">رابط التصنيف (Slug)<input required maxLength={100} value={formData.slug} onChange={event => setFormData(current => ({ ...current, slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))} placeholder="iphone" dir="ltr" className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-cyan-300/30" /><span className="block text-[10px] font-normal text-slate-600">الرابط المستخدم في بنية المتجر، ويجب أن يكون فريداً.</span></label>
              <label className="block space-y-2 text-xs font-bold text-slate-400">الوصف<textarea rows={3} maxLength={500} value={formData.description} onChange={event => setFormData(current => ({ ...current, description: event.target.value }))} placeholder="وصف مختصر يساعد العملاء في فهم التصنيف..." className="w-full resize-y rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-xs leading-6 text-white outline-none focus:border-cyan-300/30" /></label>
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"><span><span className="block text-xs font-bold text-slate-200">إتاحة التصنيف للعملاء</span><span className="mt-1 block text-[10px] text-slate-600">يمكنك إخفاؤه مؤقتاً دون حذف التصنيف.</span></span><input type="checkbox" checked={formData.is_active} onChange={event => setFormData(current => ({ ...current, is_active: event.target.checked }))} className="h-4 w-4 accent-cyan-300" /></label>
              {notice?.type === 'error' && <p role="alert" className="text-xs leading-5 text-rose-200">{notice.message}</p>}
              <div className="flex flex-col-reverse gap-2 border-t border-white/[0.06] pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={saving} onClick={() => setModalOpen(false)} className="h-11 rounded-xl border border-white/10 px-5 text-xs font-bold text-slate-400 hover:bg-white/[0.04]">إلغاء</button><button type="submit" disabled={saving} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-6 text-xs font-black text-slate-950 transition hover:bg-cyan-200 disabled:opacity-50">{saving ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />}{saving ? 'جارٍ الحفظ...' : editingCategory ? 'حفظ التعديلات' : 'إنشاء التصنيف'}</button></div>
            </form>
          </motion.section>
        </div>}
      </AnimatePresence>
    </div>
  )
}
