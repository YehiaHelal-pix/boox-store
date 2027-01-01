'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle, Check, CheckCircle2, CircleHelp, Filter, Layers3,
  LoaderCircle, Pencil, Plus, RefreshCw, Search, SlidersHorizontal,
  Trash2, X, Eye, EyeOff
} from 'lucide-react'
import type { Category, FilterDefinition } from '@/types/database'

type FilterType = NonNullable<FilterDefinition['filter_type']>
type AdminFilter = FilterDefinition & { category?: { name_ar: string | null } | null }
type FormState = {
  category_id: string
  field_name: string
  label_ar: string
  filter_type: FilterType
  filter_options: string
  display_order: string
  is_active: boolean
}
type Notice = { type: 'success' | 'error'; message: string }

const FILTER_TYPES: Array<{ value: FilterType; label: string; description: string }> = [
  { value: 'select', label: 'اختيار واحد', description: 'قائمة اختيار بقيمة واحدة' },
  { value: 'multi_select', label: 'اختيارات متعددة', description: 'السماح بتحديد أكثر من قيمة' },
  { value: 'chips', label: 'شرائح سريعة', description: 'خيارات مرئية وسريعة' },
  { value: 'range', label: 'نطاق رقمي', description: 'تصفية بين حد أدنى وأقصى' },
  { value: 'boolean', label: 'نعم / لا', description: 'قيمة ثنائية' },
]

const EMPTY_FORM: FormState = {
  category_id: '',
  field_name: '',
  label_ar: '',
  filter_type: 'select',
  filter_options: '',
  display_order: '0',
  is_active: true,
}

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
      ? data.error
      : 'تعذر إكمال العملية. حاول مرة أخرى.'
    throw new Error(message)
  }
  return data as T
}

export default function AdminFiltersPage() {
  const [filters, setFilters] = useState<AdminFilter[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingFilter, setEditingFilter] = useState<AdminFilter | null>(null)
  const [formData, setFormData] = useState<FormState>(EMPTY_FORM)
  const [search, setSearch] = useState('')
  const [visibility, setVisibility] = useState<'all' | 'active' | 'inactive'>('all')
  const [notice, setNotice] = useState<Notice | null>(null)

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    try {
      const [filtersResponse, categoriesResponse] = await Promise.all([
        fetch('/api/admin/filters', { cache: 'no-store', signal }),
        fetch('/api/categories', { cache: 'no-store', signal }),
      ])
      const [filtersData, categoriesData] = await Promise.all([
        readResponse<AdminFilter[]>(filtersResponse),
        readResponse<Category[]>(categoriesResponse),
      ])
      if (!Array.isArray(filtersData) || !Array.isArray(categoriesData)) {
        throw new Error('وصلت استجابة غير متوقعة من الخادم.')
      }
      setFilters(filtersData)
      setCategories(categoriesData)
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setNotice({ type: 'error', message: error instanceof Error ? error.message : 'تعذر تحميل الفلاتر.' })
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadData(controller.signal)
    return () => controller.abort()
  }, [loadData])

  const visibleFilters = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase()
    return filters.filter(filter => {
      const matchesSearch = !needle || [
        filter.label_ar,
        filter.field_name,
        filter.category?.name_ar ?? '',
      ].some(value => value.toLocaleLowerCase().includes(needle))
      const matchesVisibility = visibility === 'all'
        || (visibility === 'active' && filter.is_active !== false)
        || (visibility === 'inactive' && filter.is_active === false)
      return matchesSearch && matchesVisibility
    })
  }, [filters, search, visibility])

  const activeCount = filters.filter(filter => filter.is_active !== false).length
  const inactiveCount = filters.length - activeCount

  function openModal(filter?: AdminFilter) {
    setEditingFilter(filter ?? null)
    setFormData(filter ? {
      category_id: filter.category_id ?? '',
      field_name: filter.field_name,
      label_ar: filter.label_ar,
      filter_type: filter.filter_type ?? 'select',
      filter_options: Array.isArray(filter.filter_options)
        ? filter.filter_options.map(String).join('\n')
        : '',
      display_order: String(filter.display_order ?? 0),
      is_active: filter.is_active !== false,
    } : EMPTY_FORM)
    setNotice(null)
    setIsModalOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fieldName = formData.field_name.trim()
    const label = formData.label_ar.trim()
    const order = Number(formData.display_order)
    const options = formData.filter_options.split(/\r?\n/).map(value => value.trim()).filter(Boolean)

    if (!label) {
      setNotice({ type: 'error', message: 'أدخل الاسم الظاهر للفلتر.' })
      return
    }
    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(fieldName)) {
      setNotice({ type: 'error', message: 'اسم الحقل يجب أن يبدأ بحرف إنجليزي ويحتوي على حروف أو أرقام أو underscore فقط.' })
      return
    }
    if (!Number.isSafeInteger(order) || order < 0) {
      setNotice({ type: 'error', message: 'ترتيب العرض يجب أن يكون رقماً صحيحاً موجباً أو صفراً.' })
      return
    }
    if (['select', 'multi_select', 'chips'].includes(formData.filter_type) && options.length === 0) {
      setNotice({ type: 'error', message: 'أضف خياراً واحداً على الأقل لهذا النوع من الفلاتر.' })
      return
    }

    setSaving(true)
    setNotice(null)
    try {
      const payload = {
        category_id: formData.category_id || null,
        field_name: fieldName,
        label_ar: label,
        filter_type: formData.filter_type,
        filter_options: options,
        display_order: order,
        is_active: formData.is_active,
      }
      const response = await fetch(editingFilter ? `/api/admin/filters/${editingFilter.id}` : '/api/admin/filters', {
        method: editingFilter ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      await readResponse<FilterDefinition>(response)
      setIsModalOpen(false)
      setNotice({ type: 'success', message: editingFilter ? 'تم تحديث الفلتر بنجاح.' : 'تم إنشاء الفلتر بنجاح.' })
      await loadData()
    } catch (error) {
      setNotice({ type: 'error', message: error instanceof Error ? error.message : 'تعذر حفظ الفلتر.' })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(filter: AdminFilter) {
    const confirmed = window.confirm(`سيتم حذف فلتر «${filter.label_ar}» من إعدادات البحث. هل تريد المتابعة؟`)
    if (!confirmed) return
    setDeletingId(filter.id)
    setNotice(null)
    try {
      const response = await fetch(`/api/admin/filters/${filter.id}`, { method: 'DELETE' })
      await readResponse<{ success: boolean }>(response)
      setFilters(current => current.filter(item => item.id !== filter.id))
      setNotice({ type: 'success', message: `تم حذف فلتر «${filter.label_ar}».` })
    } catch (error) {
      setNotice({ type: 'error', message: error instanceof Error ? error.message : 'تعذر حذف الفلتر.' })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6" dir="rtl">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/15 bg-violet-300/[0.06] px-3 py-1.5 text-[10px] font-bold text-violet-200"><SlidersHorizontal size={13} /> إعدادات تجربة التصفح</div>
          <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">الفلاتر والمواصفات</h2>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-500 sm:text-sm">أنشئ عوامل تصفية مخصصة لكل تصنيف، واضبط نوع الحقل وخياراته وترتيبه وحالة ظهوره في واجهة المتجر.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void loadData()} disabled={loading || saving} className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> تحديث</button>
          <button type="button" onClick={() => openModal()} className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-200"><Plus size={16} /> إنشاء فلتر</button>
        </div>
      </header>

      {notice && <div role="status" className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-6 ${notice.type === 'success' ? 'border-emerald-300/15 bg-emerald-300/[0.055] text-emerald-200' : 'border-rose-300/15 bg-rose-300/[0.055] text-rose-200'}`}>{notice.type === 'success' ? <CheckCircle2 size={16} className="mt-1 shrink-0" /> : <AlertCircle size={16} className="mt-1 shrink-0" />}{notice.message}</div>}

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.07] bg-[#0d131e]/80 p-4"><div className="flex items-center gap-2 text-[11px] font-bold text-slate-500"><Filter size={15} className="text-cyan-200" /> إجمالي الفلاتر</div><strong className="mt-3 block text-2xl font-black text-white tabular-nums">{filters.length}</strong></div>
        <div className="rounded-2xl border border-emerald-300/10 bg-emerald-300/[0.035] p-4"><div className="flex items-center gap-2 text-[11px] font-bold text-slate-500"><Eye size={15} className="text-emerald-200" /> فلاتر نشطة</div><strong className="mt-3 block text-2xl font-black text-white tabular-nums">{activeCount}</strong></div>
        <div className="rounded-2xl border border-white/[0.07] bg-[#0d131e]/80 p-4"><div className="flex items-center gap-2 text-[11px] font-bold text-slate-500"><EyeOff size={15} className="text-slate-500" /> فلاتر مخفية</div><strong className="mt-3 block text-2xl font-black text-white tabular-nums">{inactiveCount}</strong></div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/[0.075] bg-[#0d131e]/80">
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1"><Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-600" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث باسم الفلتر أو الحقل أو التصنيف..." className="h-10 w-full rounded-xl border border-white/[0.07] bg-white/[0.025] pr-10 pl-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/25" /></div>
          <div className="flex rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
            {([['all', 'الكل'], ['active', 'نشط'], ['inactive', 'مخفي']] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setVisibility(value)} className={`rounded-lg px-3 py-2 text-[10px] font-bold transition ${visibility === value ? 'bg-white/[0.09] text-white' : 'text-slate-500 hover:text-slate-300'}`}>{label}</button>)}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-right">
            <thead><tr className="border-b border-white/[0.06] bg-white/[0.018] text-[10px] font-extrabold text-slate-600"><th className="px-5 py-4">الفلتر</th><th className="px-5 py-4">التصنيف</th><th className="px-5 py-4">نوع الحقل</th><th className="px-5 py-4">الترتيب</th><th className="px-5 py-4">الحالة</th><th className="px-5 py-4 text-left">إجراءات</th></tr></thead>
            <tbody className="divide-y divide-white/[0.045]">
              {loading ? <tr><td colSpan={6} className="px-5 py-16 text-center text-xs text-slate-500"><LoaderCircle size={18} className="mx-auto mb-3 animate-spin" />جارٍ تحميل إعدادات الفلاتر...</td></tr>
              : visibleFilters.length === 0 ? <tr><td colSpan={6} className="px-5 py-16 text-center"><CircleHelp size={23} className="mx-auto mb-3 text-slate-700" /><p className="text-xs font-bold text-slate-300">{filters.length ? 'لا توجد نتائج مطابقة للبحث.' : 'لم يتم إنشاء فلاتر بعد.'}</p><p className="mt-1 text-[10px] text-slate-600">ابدأ بإنشاء أول فلتر لتخصيص تجربة التصفح.</p></td></tr>
              : visibleFilters.map(filter => {
                const type = FILTER_TYPES.find(option => option.value === filter.filter_type)
                const optionCount = Array.isArray(filter.filter_options) ? filter.filter_options.length : 0
                return <tr key={filter.id} className="transition hover:bg-white/[0.018]">
                  <td className="px-5 py-4"><p className="text-xs font-bold text-slate-200">{filter.label_ar}</p><p className="mt-1 font-mono text-[10px] text-slate-600" dir="ltr">{filter.field_name}</p></td>
                  <td className="px-5 py-4 text-xs text-slate-400">{filter.category?.name_ar || 'كل التصنيفات'}</td>
                  <td className="px-5 py-4"><span className="rounded-lg border border-violet-300/10 bg-violet-300/[0.05] px-2.5 py-1.5 text-[10px] font-bold text-violet-200">{type?.label ?? 'غير محدد'}</span><p className="mt-1 text-[9px] text-slate-600">{optionCount ? `${optionCount} خيار` : 'دون خيارات'}</p></td>
                  <td className="px-5 py-4 text-xs tabular-nums text-slate-400">{filter.display_order ?? 0}</td>
                  <td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 text-[10px] font-bold ${filter.is_active === false ? 'text-slate-500' : 'text-emerald-300'}`}><span className={`h-1.5 w-1.5 rounded-full ${filter.is_active === false ? 'bg-slate-600' : 'bg-emerald-400'}`} />{filter.is_active === false ? 'مخفي' : 'نشط'}</span></td>
                  <td className="px-5 py-4"><div className="flex items-center justify-end gap-1.5"><button type="button" onClick={() => openModal(filter)} aria-label={`تعديل ${filter.label_ar}`} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.07] text-slate-400 transition hover:border-cyan-300/20 hover:bg-cyan-300/[0.07] hover:text-cyan-200"><Pencil size={15} /></button><button type="button" onClick={() => void handleDelete(filter)} disabled={deletingId === filter.id} aria-label={`حذف ${filter.label_ar}`} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.07] text-slate-500 transition hover:border-rose-300/20 hover:bg-rose-300/[0.07] hover:text-rose-200 disabled:opacity-40">{deletingId === filter.id ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={15} />}</button></div></td>
                </tr>
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.05] px-5 py-3 text-[10px] text-slate-600"><span>عرض {visibleFilters.length} من {filters.length} فلتر</span><span>إدارة مرنة · تغييرات فورية</span></div>
      </section>

      <AnimatePresence>
        {isModalOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-3 sm:p-6">
          <motion.button type="button" aria-label="إغلاق النافذة" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !saving && setIsModalOpen(false)} className="absolute inset-0 cursor-default bg-black/75 backdrop-blur-sm" />
          <motion.section role="dialog" aria-modal="true" aria-labelledby="filter-editor-title" initial={{ opacity: 0, y: 12, scale: .985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: .99 }} className="relative my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-[#101722] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4 sm:px-6"><div><p className="text-[9px] font-bold tracking-[.15em] text-cyan-200/70">FILTER CONFIGURATION</p><h3 id="filter-editor-title" className="mt-1 text-lg font-black text-white">{editingFilter ? 'تعديل الفلتر' : 'إنشاء فلتر جديد'}</h3></div><button type="button" onClick={() => !saving && setIsModalOpen(false)} disabled={saving} aria-label="إغلاق" className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-slate-500 hover:text-white"><X size={17} /></button></div>
            <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-xs font-bold text-slate-400">اسم الفلتر الظاهر<input required maxLength={80} value={formData.label_ar} onChange={event => setFormData(current => ({ ...current, label_ar: event.target.value }))} placeholder="مثال: سعة التخزين" className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-cyan-300/30" /></label>
                <label className="space-y-2 text-xs font-bold text-slate-400">اسم الحقل في قاعدة البيانات<input required maxLength={64} value={formData.field_name} onChange={event => setFormData(current => ({ ...current, field_name: event.target.value.replace(/[^a-zA-Z0-9_]/g, '') }))} placeholder="مثال: storage_size" dir="ltr" className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-cyan-300/30" /></label>
                <label className="space-y-2 text-xs font-bold text-slate-400">التصنيف المرتبط<select value={formData.category_id} onChange={event => setFormData(current => ({ ...current, category_id: event.target.value }))} className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#131c29] px-3 text-xs text-white outline-none focus:border-cyan-300/30"><option value="">كل التصنيفات</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name_ar || category.name}</option>)}</select></label>
                <label className="space-y-2 text-xs font-bold text-slate-400">نوع الفلتر<select value={formData.filter_type} onChange={event => setFormData(current => ({ ...current, filter_type: event.target.value as FilterType }))} className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#131c29] px-3 text-xs text-white outline-none focus:border-cyan-300/30">{FILTER_TYPES.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}</select></label>
                <label className="space-y-2 text-xs font-bold text-slate-400">ترتيب العرض<input type="number" min="0" step="1" value={formData.display_order} onChange={event => setFormData(current => ({ ...current, display_order: event.target.value }))} className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-cyan-300/30" /></label>
              </div>
              {['select', 'multi_select', 'chips'].includes(formData.filter_type) && <label className="block space-y-2 text-xs font-bold text-slate-400">خيارات الفلتر <span className="font-normal text-slate-600">— اكتب كل خيار في سطر مستقل</span><textarea required rows={5} value={formData.filter_options} onChange={event => setFormData(current => ({ ...current, filter_options: event.target.value }))} placeholder={'128GB\n256GB\n512GB'} className="w-full resize-y rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-sm leading-7 text-white outline-none focus:border-cyan-300/30" /></label>}
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"><span><span className="block text-xs font-bold text-slate-200">إظهار الفلتر في المتجر</span><span className="mt-1 block text-[10px] text-slate-600">يمكنك إخفاؤه مؤقتاً دون حذفه.</span></span><input type="checkbox" checked={formData.is_active} onChange={event => setFormData(current => ({ ...current, is_active: event.target.checked }))} className="h-4 w-4 accent-cyan-300" /></label>
              {notice?.type === 'error' && <p role="alert" className="text-xs leading-5 text-rose-200">{notice.message}</p>}
              <div className="flex flex-col-reverse gap-2 border-t border-white/[0.06] pt-4 sm:flex-row sm:justify-end"><button type="button" disabled={saving} onClick={() => setIsModalOpen(false)} className="h-11 rounded-xl border border-white/10 px-5 text-xs font-bold text-slate-400 hover:bg-white/[0.04]">إلغاء</button><button type="submit" disabled={saving} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-6 text-xs font-black text-slate-950 transition hover:bg-cyan-200 disabled:opacity-50">{saving ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />}{saving ? 'جارٍ الحفظ...' : editingFilter ? 'حفظ التعديلات' : 'إنشاء الفلتر'}</button></div>
            </form>
          </motion.section>
        </div>}
      </AnimatePresence>
    </div>
  )
}
