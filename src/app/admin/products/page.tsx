'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  IoAddOutline, 
  IoSearchOutline, 
  IoFilterOutline, 
  IoEllipsisHorizontal,
  IoPencilOutline,
  IoTrashOutline,
  IoEyeOutline,
  IoCubeOutline,
  IoChevronBackOutline,
  IoChevronForwardOutline,
  IoCheckmarkCircleOutline,
  IoCloseCircleOutline,
  IoStarOutline,
  IoStar
} from 'react-icons/io5'
import Link from 'next/link'
import Image from 'next/image'

interface Product {
  id: string
  name: string | null
  category_name_ar: string | null
  price: number | null
  original_price?: number
  image_url: string
  in_stock: boolean
  is_featured: boolean
  is_visible: boolean
  created_at: string
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    fetchProducts()
  }, [])

  async function fetchProducts() {
    setLoading(true)
    try {
      const res = await fetch('/api/products?scope=admin')
      const data = await res.json()
      if (Array.isArray(data)) {
        setProducts(data)
      }
    } catch (err) {
      console.error('Failed to fetch products', err)
    } finally {
      setLoading(false)
    }
  }

  const filteredProducts = products.filter(p => {
    const q = search.toLowerCase()
    const matchesSearch = (p.name ?? '').toLowerCase().includes(q) || (p.category_name_ar ?? '').toLowerCase().includes(q)
    const matchesCategory = filterCategory === 'all' || p.category_name_ar === filterCategory
    return matchesSearch && matchesCategory
  })

  async function handleDelete(id: string) {
    setDeleting(true)
    setDeleteError(null)
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setProducts(prev => prev.filter(p => p.id !== id))
        setShowDeleteModal(null)
      } else {
        const data = await res.json().catch(() => null)
        setDeleteError(data?.error ?? 'فشل حذف المنتج، حاول مرة أخرى')
      }
    } catch (err) {
      console.error('Failed to delete product', err)
      setDeleteError('فشل حذف المنتج، تحقق من الاتصال وحاول مرة أخرى')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="adm-page space-y-8">
      {/* Header Actions */}
      <div className="adm-page-head">
        <div>
          <p className="adm-eyebrow">Boox Admin</p>
          <h1 className="text-3xl font-black text-white">إدارة المنتجات</h1>
          <p className="text-gray-400 mt-1">تعديل، إضافة أو حذف المنتجات من المتجر.</p>
        </div>
        <Link href="/admin/products/new">
          <button className="cta-glossy adm-btn-primary flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold text-white shadow-xl">
            <IoAddOutline className="text-xl" />
            إضافة منتج جديد
          </button>
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="adm-toolbar flex flex-col md:flex-row gap-4 p-4 rounded-[24px] border border-white/5 bg-[#151922]/40 backdrop-blur-sm">
        <div className="relative flex-1">
          <IoSearchOutline className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" />
          <input 
            type="text" 
            placeholder="البحث بالاسم أو القسم..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/5 border border-white/5 rounded-xl py-3 pr-12 pl-4 text-sm text-white outline-none focus:border-cyan-400/50 transition-colors"
          />
        </div>
        <div className="flex items-center gap-2 min-w-[200px]">
          <IoFilterOutline className="text-gray-500" />
          <select 
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="flex-1 bg-white/5 border border-white/5 rounded-xl py-3 px-4 text-sm text-white outline-none focus:border-cyan-400/50 transition-colors appearance-none"
          >
            <option value="all" className="bg-[#151922]">كل الأقسام</option>
            {/* Categories would be dynamically loaded here */}
            <option value="iPhone" className="bg-[#151922]">آيفون</option>
            <option value="iPad" className="bg-[#151922]">آيباد</option>
            <option value="MacBook" className="bg-[#151922]">ماك بوك</option>
          </select>
        </div>
      </div>

      {/* Table Section */}
      <div className="adm-table-card rounded-[32px] border border-white/5 bg-[#151922]/50 backdrop-blur-xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                <th className="px-6 py-5 text-sm font-black text-gray-400">المنتج</th>
                <th className="px-6 py-5 text-sm font-black text-gray-400">القسم</th>
                <th className="px-6 py-5 text-sm font-black text-gray-400">السعر</th>
                <th className="px-6 py-5 text-sm font-black text-gray-400 text-center">التوفر</th>
                <th className="px-6 py-5 text-sm font-black text-gray-400 text-center">مميز</th>
                <th className="px-6 py-5 text-sm font-black text-gray-400 text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              <AnimatePresence>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10">
                       <div className="adm-skeleton" aria-label="جارٍ تحميل المنتجات"><i/><i/><i/></div>
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                   <tr>
                    <td colSpan={6} className="px-6 py-10">
                       <div className="adm-empty">
                          <IoCubeOutline />
                          <p>لا توجد منتجات تطابق البحث</p>
                       </div>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => (
                    <motion.tr 
                      key={p.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="hover:bg-white/[0.02] transition-colors group"
                    >
                      <td className="px-6 py-4" data-label="المنتج">
                        <div className="flex items-center gap-4">
                          <div className="relative w-12 h-12 rounded-xl bg-white/[0.03] border border-white/5 overflow-hidden flex items-center justify-center p-1 group-hover:border-cyan-400/30 transition-colors">
                            <Image 
                              src={p.image_url || '/placeholder.png'} 
                              alt={p.name ?? 'منتج'} 
                              width={40} 
                              height={40} 
                              className="object-contain drop-shadow-lg"
                            />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors">{p.name}</p>
                            <p className="text-[10px] text-gray-500 mt-1 uppercase tracking-tighter">ID: {p.id.split('-')[0]}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4" data-label="القسم">
                        <span className="adm-badge adm-badge-violet">
                          {p.category_name_ar ?? 'غير مصنّف'}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-black text-sm text-cyan-400" data-label="السعر">
                        {p.price != null && p.price > 0 ? `${p.price.toLocaleString('ar-EG')} ج.م` : 'اطلب عرض سعر'}
                      </td>
                      <td className="px-6 py-4" data-label="التوفر">
                        <div className="flex justify-center">
                          {p.in_stock ? (
                            <span className="adm-badge adm-badge-ok"><IoCheckmarkCircleOutline /> متوفر</span>
                          ) : (
                            <span className="adm-badge adm-badge-danger"><IoCloseCircleOutline /> غير متوفر</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4" data-label="مميز">
                        <div className="flex justify-center">
                          {p.is_featured ? (
                            <IoStar className="text-amber-400 text-lg" />
                          ) : (
                            <IoStarOutline className="text-white/10 text-lg" />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-left" data-label="الإجراءات">
                        <div className="flex items-center justify-end gap-2">
                           <Link href={`/products/${p.id}`} target="_blank" className="adm-icon-btn p-2.5 rounded-xl bg-white/5 border border-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all" title="معاينة" aria-label="معاينة المنتج">
                              <IoEyeOutline />
                           </Link>
                           <Link href={`/admin/products/${p.id}`} className="adm-icon-btn p-2.5 rounded-xl bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 hover:bg-cyan-400 hover:text-black transition-all" title="تعديل" aria-label="تعديل المنتج">
                              <IoPencilOutline />
                           </Link>
                           <button 
                             onClick={() => { setShowDeleteModal(p.id); setDeleteError(null) }}
                             className="adm-icon-btn p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 hover:bg-rose-500 hover:text-white transition-all" 
                             title="حذف" aria-label="حذف المنتج"
                           >
                              <IoTrashOutline />
                           </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="px-6 py-5 border-t border-white/5 bg-white/[0.01] flex items-center justify-between text-xs font-bold text-gray-500">
           <p>عرض {filteredProducts.length} من أصل {products.length} منتج</p>
           <div className="flex items-center gap-2">
              <button aria-label="الصفحة السابقة" className="adm-icon-btn p-2 rounded-lg bg-white/5 border border-white/5 disabled:opacity-30 cursor-not-allowed">
                 <IoChevronForwardOutline className="rotate-180" />
              </button>
              <div className="flex items-center gap-1">
                 <span className="w-8 h-8 rounded-lg bg-cyan-400 text-black flex items-center justify-center">١</span>
              </div>
              <button aria-label="الصفحة التالية" className="adm-icon-btn p-2 rounded-lg bg-white/5 border border-white/5 disabled:opacity-30 cursor-not-allowed">
                 <IoChevronBackOutline className="rotate-180" />
              </button>
           </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
           <div className="adm-modal-backdrop absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => { if (!deleting) { setShowDeleteModal(null); setDeleteError(null) } }}></div>
           <motion.div 
             initial={{ scale: 0.9, opacity: 0 }}
             animate={{ scale: 1, opacity: 1 }}
             className="adm-modal relative w-full max-w-sm rounded-[32px] border border-white/10 bg-[#151922] p-8 shadow-2xl text-center" role="alertdialog" aria-modal="true" aria-label="تأكيد حذف المنتج"
           >
              <div className="w-16 h-16 rounded-full bg-rose-500/20 text-rose-500 flex items-center justify-center mx-auto mb-6">
                 <IoTrashOutline className="text-3xl" />
              </div>
              <h3 className="text-xl font-black text-white">هل أنت متأكد؟</h3>
              <p className="text-gray-400 mt-2 text-sm leading-relaxed">
                لا يمكن التراجع عن هذه العملية بعد إتمامها. سيتم حذف المنتج نهائياً من قاعدة البيانات.
              </p>
              {deleteError && (
                <p role="alert" className="mt-4 text-sm font-bold text-rose-400">{deleteError}</p>
              )}
              <div className="mt-8 flex gap-3">
                 <button
                   type="button"
                   disabled={deleting}
                   onClick={() => handleDelete(showDeleteModal)}
                   className="adm-btn-danger flex-1 text-white font-bold py-3 rounded-2xl transition-colors disabled:opacity-60"
                 >
                   {deleting ? 'جارٍ الحذف…' : 'نعم، احذف المنتج'}
                 </button>
                 <button
                   type="button"
                   disabled={deleting}
                   onClick={() => { setShowDeleteModal(null); setDeleteError(null) }}
                   className="adm-btn-ghost flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-2xl border border-white/5 transition-colors disabled:opacity-60"
                 >
                   تراجع
                 </button>
              </div>
           </motion.div>
        </div>
      )}
    </div>
  )
}
