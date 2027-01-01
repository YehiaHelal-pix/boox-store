'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle, CheckCircle2, ChevronDown, Eye, Filter, LoaderCircle,
  Package, Plus, RefreshCw, Search, Star, Trash2, X
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import type { Category, Product } from '@/types/database'

const PAGE_SIZE = 50

async function readJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
      ? data.error
      : 'تعذر إكمال العملية.'
    throw new Error(message)
  }
  return data as T
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const requestSequence = useRef(0)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let active = true
    fetch('/api/categories', { cache: 'no-store' })
      .then(readJson<Category[]>)
      .then(data => {
        if (active && Array.isArray(data)) setCategories(data)
      })
      .catch(cause => {
        if (active) setError(cause instanceof Error ? cause.message : 'تعذر تحميل التصنيفات.')
      })
    return () => { active = false }
  }, [])

  const fetchProducts = useCallback(async (offset: number, append: boolean) => {
    const requestId = ++requestSequence.current
    if (append) setLoadingMore(true)
    else setLoading(true)
    setError('')
    setNotice('')
    try {
      const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) })
      if (debouncedSearch) params.set('search', debouncedSearch)
      if (filterCategory !== 'all') params.set('category', filterCategory)
      const response = await fetch(`/api/products?${params.toString()}`, { cache: 'no-store' })
      const data = await readJson<Product[]>(response)
      if (!Array.isArray(data)) throw new Error('وصلت استجابة غير صالحة لقائمة المنتجات.')
      if (requestId !== requestSequence.current) return
      setProducts(current => append
        ? [...current, ...data.filter(product => !current.some(existing => existing.id === product.id))]
        : data)
      setHasMore(response.headers.get('X-Has-More') === 'true')
    } catch (cause) {
      if (requestId === requestSequence.current) {
        setError(cause instanceof Error ? cause.message : 'تعذر تحميل المنتجات.')
      }
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false)
        setLoadingMore(false)
      }
    }
  }, [debouncedSearch, filterCategory])

  useEffect(() => {
    void fetchProducts(0, false)
    return () => { requestSequence.current += 1 }
  }, [fetchProducts])

  async function handleDelete(id: string) {
    setDeletingId(id)
    setError('')
    setNotice('')
    try {
      const response = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' })
      await readJson<{ success: boolean }>(response)
      setProducts(current => current.filter(product => product.id !== id))
      setShowDeleteModal(null)
      setNotice('تم حذف المنتج وتحديث قائمة المخزون.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'تعذر حذف المنتج.')
    } finally {
      setDeletingId(null)
    }
  }

  const inStockCount = products.filter(product => product.in_stock).length
  const visibleCount = products.filter(product => product.is_visible && product.is_available).length
  const selectedProduct = products.find(product => product.id === showDeleteModal)

  return (
    <div className="space-y-6" dir="rtl">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-300/[0.06] px-3 py-1.5 text-[10px] font-bold text-cyan-200"><Package size={13} /> كتالوج ومخزون المتجر</div>
          <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">إدارة المنتجات</h2>
          <p className="mt-2 text-xs leading-6 text-slate-500 sm:text-sm">ابحث داخل الكتالوج، راجع حالة التوفر والظهور، وأدر المنتجات من واجهة واحدة.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void fetchProducts(0, false)} disabled={loading} className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> تحديث</button>
          <Link href="/admin/products/new" className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-200"><Plus size={16} /> إضافة منتج</Link>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.07] bg-[#0d131e]/80 p-4"><p className="text-[10px] font-bold text-slate-500">المنتجات المحمّلة</p><strong className="mt-2 block text-2xl font-black text-white tabular-nums">{products.length.toLocaleString('ar-EG')}</strong></div>
        <div className="rounded-2xl border border-emerald-300/10 bg-emerald-300/[0.035] p-4"><p className="text-[10px] font-bold text-slate-500">متاح في المخزون · من النتائج المحمّلة</p><strong className="mt-2 block text-2xl font-black text-white tabular-nums">{inStockCount.toLocaleString('ar-EG')}</strong></div>
        <div className="rounded-2xl border border-cyan-300/10 bg-cyan-300/[0.035] p-4"><p className="text-[10px] font-bold text-slate-500">ظاهر للعملاء · من النتائج المحمّلة</p><strong className="mt-2 block text-2xl font-black text-white tabular-nums">{visibleCount.toLocaleString('ar-EG')}</strong></div>
      </section>

      <section className="rounded-2xl border border-white/[0.075] bg-[#0d131e]/80 p-3 sm:p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_240px]">
          <label className="relative block"><Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-600" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث باسم المنتج أو الموديل أو الوصف..." aria-label="البحث في المنتجات" className="h-11 w-full rounded-xl border border-white/[0.07] bg-white/[0.025] pr-10 pl-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/25" /></label>
          <label className="relative block"><span className="sr-only">تصفية حسب التصنيف</span><select value={filterCategory} onChange={event => setFilterCategory(event.target.value)} className="h-11 w-full appearance-none rounded-xl border border-white/[0.07] bg-[#131c29] px-3 pr-4 text-xs font-semibold text-slate-200 outline-none focus:border-cyan-300/25"><option value="all">كل التصنيفات</option>{categories.map(category => <option key={category.id} value={category.slug}>{category.name_ar || category.name}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /></label>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 text-[10px] text-slate-600"><span>بحث وتصنيف على الخادم · تحميل تدريجي</span><span>{filterCategory === 'all' ? 'جميع التصنيفات' : categories.find(category => category.slug === filterCategory)?.name_ar || 'تصنيف محدد'}</span></div>
      </section>

      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-300/15 bg-rose-300/[0.055] px-4 py-3 text-xs text-rose-200"><AlertCircle size={16} />{error}</div>}
      {notice && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-300/15 bg-emerald-300/[0.05] px-4 py-3 text-xs text-emerald-200"><CheckCircle2 size={16} />{notice}</div>}

      <section className="overflow-hidden rounded-2xl border border-white/[0.075] bg-[#0d131e]/80 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-right">
            <thead><tr className="border-b border-white/[0.06] bg-white/[0.018] text-[10px] font-extrabold text-slate-600"><th className="px-5 py-4">المنتج</th><th className="px-5 py-4">التصنيف</th><th className="px-5 py-4">السعر</th><th className="px-5 py-4 text-center">المخزون</th><th className="px-5 py-4 text-center">الظهور</th><th className="px-5 py-4 text-center">مميز</th><th className="px-5 py-4 text-left">الإجراءات</th></tr></thead>
            <tbody className="divide-y divide-white/[0.045]">
              {loading ? <tr><td colSpan={7} className="px-5 py-20 text-center text-xs text-slate-500"><LoaderCircle size={18} className="mx-auto mb-3 animate-spin" />جارٍ تحميل المنتجات...</td></tr>
              : products.length === 0 ? <tr><td colSpan={7} className="px-5 py-20 text-center"><Package size={25} className="mx-auto mb-3 text-slate-700" /><p className="text-xs font-bold text-slate-300">لا توجد منتجات مطابقة</p><p className="mt-1 text-[10px] text-slate-600">جرّب تغيير عبارة البحث أو التصنيف.</p></td></tr>
              : products.map(product => <motion.tr key={product.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="transition hover:bg-white/[0.018]">
                <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.025] p-1">{product.image_url ? <Image src={product.image_url} alt={product.name} width={42} height={42} className="h-full w-full object-contain" /> : <Package size={17} className="text-slate-700" />}</div><div className="min-w-0"><p className="max-w-[230px] truncate text-xs font-bold text-slate-200">{product.name}</p><p className="mt-1 text-[9px] text-slate-600" dir="ltr">{product.model || product.id.slice(0, 8)}</p></div></div></td>
                <td className="px-5 py-4"><span className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5 py-1.5 text-[10px] font-semibold text-slate-400">{product.category_name_ar || product.category || 'غير مصنف'}</span></td>
                <td className="px-5 py-4 text-xs font-black text-slate-200">{product.price_on_inquiry || product.price_hidden || product.price === null ? <span className="font-semibold text-slate-500">حسب الاستفسار</span> : <span className="text-cyan-200">{product.price.toLocaleString('ar-EG')} ج.م</span>}</td>
                <td className="px-5 py-4 text-center"><span className={`inline-flex items-center gap-1.5 text-[10px] font-bold ${product.in_stock ? 'text-emerald-200' : 'text-rose-200'}`}><span className={`h-1.5 w-1.5 rounded-full ${product.in_stock ? 'bg-emerald-400' : 'bg-rose-400'}`} />{product.in_stock ? 'متاح' : 'نفد'}</span></td>
                <td className="px-5 py-4 text-center"><span className={`text-[10px] font-bold ${product.is_visible && product.is_available ? 'text-emerald-200' : 'text-slate-500'}`}>{product.is_visible && product.is_available ? 'ظاهر' : 'مخفي'}</span></td>
                <td className="px-5 py-4 text-center">{product.is_featured ? <Star size={15} className="mx-auto fill-amber-300/20 text-amber-200" /> : <span className="text-slate-700">—</span>}</td>
                <td className="px-5 py-4"><div className="flex items-center justify-end gap-1.5"><Link href={`/products/${product.id}`} target="_blank" rel="noopener noreferrer" aria-label={`معاينة ${product.name}`} className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.07] text-slate-500 transition hover:bg-white/[0.05] hover:text-white"><Eye size={15} /></Link><Link href={`/admin/products/${product.id}`} aria-label={`تعديل ${product.name}`} className="grid h-9 w-9 place-items-center rounded-lg border border-cyan-300/15 bg-cyan-300/[0.05] text-cyan-200 transition hover:bg-cyan-300/10"><Filter size={15} /></Link><button type="button" onClick={() => setShowDeleteModal(product.id)} aria-label={`حذف ${product.name}`} className="grid h-9 w-9 place-items-center rounded-lg border border-rose-300/10 text-rose-300/70 transition hover:bg-rose-300/[0.07] hover:text-rose-200"><Trash2 size={15} /></button></div></td>
              </motion.tr>)}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-white/[0.055] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-[10px] text-slate-600">تم تحميل {products.length.toLocaleString('ar-EG')} منتج من النتائج المطابقة</p>
          {hasMore ? <button type="button" onClick={() => void fetchProducts(products.length, true)} disabled={loadingMore || loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-cyan-300/15 bg-cyan-300/[0.055] px-4 text-[10px] font-bold text-cyan-100 transition hover:bg-cyan-300/10 disabled:opacity-50">{loadingMore ? <LoaderCircle size={14} className="animate-spin" /> : <Plus size={14} />}{loadingMore ? 'جارٍ تحميل المزيد...' : 'تحميل المزيد'}</button> : <span className="text-[10px] text-slate-700">{products.length ? 'وصلت إلى نهاية النتائج' : 'لا توجد نتائج للعرض'}</span>}
        </div>
      </section>

      {showDeleteModal && <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" dir="rtl">
        <button type="button" aria-label="إغلاق نافذة الحذف" onClick={() => !deletingId && setShowDeleteModal(null)} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
        <motion.section role="dialog" aria-modal="true" aria-labelledby="delete-product-title" initial={{ opacity: 0, y: 10, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#101722] p-6 shadow-2xl">
          <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-rose-300/15 bg-rose-300/[0.07] text-rose-200"><Trash2 size={18} /></span><div><h3 id="delete-product-title" className="text-base font-black text-white">تأكيد حذف المنتج</h3><p className="mt-2 text-xs leading-6 text-slate-500">سيتم حذف المنتج المحدد من الكتالوج. لا يمكن التراجع عن هذه العملية.</p>{selectedProduct && <p className="mt-2 text-xs font-bold text-slate-200">{selectedProduct.name}</p>}</div></div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={Boolean(deletingId)} onClick={() => setShowDeleteModal(null)} className="h-10 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-400 hover:bg-white/[0.04] disabled:opacity-50">إلغاء</button><button type="button" disabled={Boolean(deletingId)} onClick={() => void handleDelete(showDeleteModal)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 text-xs font-black text-white transition hover:bg-rose-400 disabled:opacity-50">{deletingId ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}{deletingId ? 'جارٍ الحذف...' : 'حذف المنتج'}</button></div>
        </motion.section>
      </div>}
    </div>
  )
}
