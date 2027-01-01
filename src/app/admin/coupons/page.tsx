'use client'

import { useEffect, useState } from 'react'
import { Plus, Save, Trash2, TicketPercent, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react'
import type { Coupon } from '@/lib/coupons'

type Notice = { type: 'success' | 'error'; message: string }

function emptyCoupon(): Coupon {
  return {
    code: '',
    discount_type: 'percentage',
    discount_value: 10,
    min_order: 0,
    max_uses: null,
    used_count: 0,
    is_active: true,
    expires_at: null,
  }
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)

  async function loadCoupons() {
    setLoading(true)
    try {
      const response = await fetch('/api/admin/coupons', { cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'تعذر تحميل الكوبونات.')
      if (!Array.isArray(data)) throw new Error('استجابة الكوبونات غير صالحة.')
      setCoupons(data)
      setNotice(null)
    } catch (error) {
      setNotice({ type: 'error', message: error instanceof Error ? error.message : 'تعذر تحميل الكوبونات.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadCoupons()
  }, [])

  function updateCoupon(index: number, patch: Partial<Coupon>) {
    setCoupons((current) => current.map((coupon, i) => i === index ? { ...coupon, ...patch } : coupon))
  }

  async function saveCoupons() {
    setSaving(true)
    setNotice(null)
    try {
      const response = await fetch('/api/admin/coupons', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coupons }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'تعذر حفظ الكوبونات.')
      setCoupons(data)
      setNotice({ type: 'success', message: 'تم حفظ الكوبونات وتحديث قواعد استخدامها.' })
    } catch (error) {
      setNotice({ type: 'error', message: error instanceof Error ? error.message : 'تعذر حفظ الكوبونات.' })
    } finally {
      setSaving(false)
    }
  }

  function addCoupon() {
    setCoupons((current) => [...current, emptyCoupon()])
    setNotice(null)
  }

  function removeCoupon(index: number) {
    const coupon = coupons[index]
    if (coupon.used_count > 0) {
      const confirmed = window.confirm(
        `هذا الكوبون استُخدم ${coupon.used_count} مرة. حذفه يمنع استخدامه لاحقًا لكنه لا يحذف سجلات الطلبات السابقة. متابعة؟`,
      )
      if (!confirmed) return
    }
    setCoupons((current) => current.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-8" dir="rtl">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
            <TicketPercent size={24} />
          </div>
          <h1 className="text-3xl font-black text-white">إدارة الكوبونات</h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-400">
            أنشئ أكواد الخصم وحدد قيمتها والحد الأدنى وتاريخ الانتهاء وعدد مرات الاستخدام.
            يتم احتساب الخصم وتحديث عداد الاستخدام داخل معاملة إنشاء الطلب على الخادم.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void loadCoupons()}
            disabled={loading || saving}
            className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-white/10 px-5 text-sm font-bold text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw size={16} /> تحديث
          </button>
          <button
            type="button"
            onClick={addCoupon}
            disabled={loading || saving}
            className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-5 text-sm font-bold text-cyan-200 transition hover:bg-cyan-400/20 disabled:opacity-50"
          >
            <Plus size={17} /> إضافة كوبون
          </button>
          <button
            type="button"
            onClick={() => void saveCoupons()}
            disabled={loading || saving}
            className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-cyan-300 px-6 text-sm font-black text-slate-950 transition hover:bg-cyan-200 disabled:opacity-50"
          >
            <Save size={17} /> {saving ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
          </button>
        </div>
      </header>

      {notice && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${
            notice.type === 'success'
              ? 'border-emerald-400/20 bg-emerald-400/5 text-emerald-200'
              : 'border-rose-400/20 bg-rose-400/5 text-rose-200'
          }`}
        >
          {notice.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{notice.message}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-white/10 bg-white/[0.02] px-6 py-20 text-center text-slate-400">
          جارٍ تحميل إعدادات الكوبونات...
        </div>
      ) : coupons.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-16 text-center">
          <TicketPercent className="mx-auto mb-4 text-slate-500" size={32} />
          <p className="font-bold text-white">لا توجد كوبونات حاليًا</p>
          <p className="mt-2 text-sm text-slate-400">أضف أول كوبون لتفعيله في سلة المشتريات.</p>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {coupons.map((coupon, index) => (
            <section key={`${coupon.code || 'new'}-${index}`} className="rounded-3xl border border-white/10 bg-[#0b111b] p-5 shadow-xl md:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-400/10 text-violet-300">
                    <TicketPercent size={19} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-black tracking-wider text-white">{coupon.code || 'كوبون جديد'}</p>
                    <p className="mt-1 text-xs text-slate-500">استخدامات مسجلة: {coupon.used_count}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-300">
                    <input
                      type="checkbox"
                      checked={coupon.is_active}
                      onChange={(event) => updateCoupon(index, { is_active: event.target.checked })}
                      className="h-4 w-4 accent-cyan-400"
                    />
                    نشط
                  </label>
                  <button
                    type="button"
                    onClick={() => removeCoupon(index)}
                    className="rounded-xl p-2 text-rose-300 transition hover:bg-rose-400/10"
                    aria-label="حذف الكوبون"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-xs font-bold text-slate-400">
                  رمز الكوبون
                  <input
                    value={coupon.code}
                    onChange={(event) => updateCoupon(index, { code: event.target.value.toUpperCase().replace(/\s/g, '') })}
                    maxLength={32}
                    placeholder="BOOX15"
                    dir="ltr"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm font-black tracking-wider text-white outline-none focus:border-cyan-300/50"
                  />
                </label>
                <label className="space-y-2 text-xs font-bold text-slate-400">
                  نوع الخصم
                  <select
                    value={coupon.discount_type}
                    onChange={(event) => updateCoupon(index, { discount_type: event.target.value as Coupon['discount_type'] })}
                    className="w-full rounded-xl border border-white/10 bg-[#111927] px-3 py-3 text-sm text-white outline-none focus:border-cyan-300/50"
                  >
                    <option value="percentage">نسبة مئوية %</option>
                    <option value="fixed">مبلغ ثابت بالجنيه</option>
                  </select>
                </label>
                <label className="space-y-2 text-xs font-bold text-slate-400">
                  قيمة الخصم {coupon.discount_type === 'percentage' ? '(%)' : '(جنيه)'}
                  <input
                    type="number"
                    min="0.01"
                    max={coupon.discount_type === 'percentage' ? 100 : 1000000}
                    step="0.01"
                    value={coupon.discount_value}
                    onChange={(event) => updateCoupon(index, { discount_value: Number(event.target.value) })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none focus:border-cyan-300/50"
                  />
                </label>
                <label className="space-y-2 text-xs font-bold text-slate-400">
                  الحد الأدنى للطلب (جنيه)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={coupon.min_order}
                    onChange={(event) => updateCoupon(index, { min_order: Number(event.target.value) })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none focus:border-cyan-300/50"
                  />
                </label>
                <label className="space-y-2 text-xs font-bold text-slate-400">
                  الحد الأقصى للاستخدام
                  <input
                    type="number"
                    min={Math.max(1, coupon.used_count)}
                    step="1"
                    value={coupon.max_uses ?? ''}
                    onChange={(event) => updateCoupon(index, { max_uses: event.target.value === '' ? null : Number(event.target.value) })}
                    placeholder="غير محدود"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none focus:border-cyan-300/50"
                  />
                </label>
                <label className="space-y-2 text-xs font-bold text-slate-400">
                  تاريخ انتهاء الصلاحية
                  <input
                    type="date"
                    value={coupon.expires_at?.slice(0, 10) ?? ''}
                    onChange={(event) => updateCoupon(index, { expires_at: event.target.value || null })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none focus:border-cyan-300/50"
                  />
                </label>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-4 text-xs text-slate-500">
                <span>الخصم لا يتجاوز إجمالي المنتجات</span>
                <span>الاستخدامات: {coupon.used_count}{coupon.max_uses === null ? ' / غير محدود' : ` / ${coupon.max_uses}`}</span>
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="text-xs leading-6 text-slate-500">
        عداد الاستخدام محفوظ من الخادم ولا يمكن تعديله من هذه الشاشة. عند بلوغ الحد الأقصى أو انتهاء التاريخ،
        يختفي الكوبون من قائمة الأكواد المتاحة، ويرفضه الخادم حتى لو كان محفوظًا في متصفح العميل.
      </p>
    </div>
  )
}
