'use client'

import { useCallback, useEffect, useState } from 'react'
import { Crosshair, MapPin, Plus, Trash2, Navigation, ShieldCheck, LoaderCircle } from 'lucide-react'
import { useCustomer } from '@/hooks/useCustomer'

type SavedAddress = {
  id: string
  label: string
  recipient_name: string
  recipient_phone: string
  address_line: string
  city: string
  district: string | null
  building: string | null
  apartment: string | null
  landmark: string | null
  latitude: number | null
  longitude: number | null
  is_default: boolean
}

type AddressForm = {
  label: string
  recipient_name: string
  recipient_phone: string
  address_line: string
  city: string
  district: string
  building: string
  apartment: string
  landmark: string
  latitude: number | null
  longitude: number | null
}

const emptyForm: AddressForm = {
  label: 'المنزل',
  recipient_name: '',
  recipient_phone: '',
  address_line: '',
  city: '',
  district: '',
  building: '',
  apartment: '',
  landmark: '',
  latitude: null,
  longitude: null,
}

export default function AccountPageClient() {
  const { customer, saveCustomer, isLoaded } = useCustomer()
  const [addresses, setAddresses] = useState<SavedAddress[]>([])
  const [form, setForm] = useState<AddressForm>(emptyForm)
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [locating, setLocating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null)

  const loadAddresses = useCallback(async () => {
    const response = await fetch('/api/customer-addresses', { cache: 'no-store' })
    const data = await response.json() as { addresses?: SavedAddress[]; error?: string }
    if (!response.ok) throw new Error(data.error || 'تعذر تحميل عناوين التوصيل')
    setAddresses(Array.isArray(data.addresses) ? data.addresses : [])
  }, [])

  useEffect(() => {
    if (!isLoaded) return
    let active = true
    const initialize = async () => {
      try {
        await fetch('/api/customer-sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: customer.name,
            phone: customer.phone,
            viewed_products: customer.viewed_products,
            favorite_ids: customer.favorite_ids,
          }),
        })
        await loadAddresses()
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : 'تعذر تحميل الحساب')
      } finally {
        if (active) setLoading(false)
      }
    }
    void initialize()
    return () => { active = false }
  }, [isLoaded, customer.name, customer.phone, customer.viewed_products, customer.favorite_ids, loadAddresses])

  function update<K extends keyof AddressForm>(key: K, value: AddressForm[K]) {
    setForm(previous => ({ ...previous, [key]: value }))
  }

  async function detectLocation() {
    setMessage('')
    if (!('geolocation' in navigator)) {
      setMessage('المتصفح لا يدعم تحديد الموقع. يمكنك إدخال العنوان يدوياً.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(async position => {
      const latitude = position.coords.latitude
      const longitude = position.coords.longitude
      setLocationAccuracy(position.coords.accuracy)
      setForm(previous => ({ ...previous, latitude, longitude }))
      try {
        const response = await fetch(`/api/geolocation/reverse?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`, { cache: 'no-store' })
        const data = await response.json() as {
          address?: { road?: string; neighbourhood?: string; district?: string; city?: string; country?: string }
          display_name?: string
          error?: string
        }
        if (!response.ok) throw new Error(data.error || 'تعذر قراءة العنوان من الخريطة')
        const address = data.address ?? {}
        setForm(previous => ({
          ...previous,
          address_line: [address.road, address.neighbourhood].filter(Boolean).join('، ') || data.display_name || previous.address_line,
          district: address.district || address.neighbourhood || previous.district,
          city: address.city || address.country || previous.city,
          latitude,
          longitude,
        }))
        setMessage('تم تحديد موقعك. راجع العنوان وأكمل بيانات المبنى والشقة قبل الحفظ.')
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'تم حفظ الإحداثيات، لكن تعذر تحويلها إلى عنوان.')
      } finally {
        setLocating(false)
      }
    }, error => {
      const reasons: Record<number, string> = {
        1: 'لم تسمح بإذن الموقع. فعّل إذن الموقع للمتصفح أو أدخل العنوان يدوياً.',
        2: 'تعذر تحديد موقع الجهاز حالياً. حاول مرة أخرى أو أدخل العنوان يدوياً.',
        3: 'استغرق تحديد الموقع وقتاً طويلاً. حاول مرة أخرى.',
      }
      setMessage(reasons[error.code] || 'تعذر تحديد الموقع.')
      setLocating(false)
    }, { enableHighAccuracy: true, timeout: 18_000, maximumAge: 0 })
  }

  async function saveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      const response = await fetch('/api/customer-addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, is_default: addresses.length === 0 }),
      })
      const data = await response.json() as { address?: SavedAddress; error?: string }
      if (!response.ok || !data.address) throw new Error(data.error || 'تعذر حفظ العنوان')
      setAddresses(previous => [data.address!, ...previous.map(item => ({ ...item, is_default: false }))])
      if (form.recipient_name.trim()) saveCustomer({ name: form.recipient_name.trim() })
      if (form.recipient_phone.trim()) saveCustomer({ phone: form.recipient_phone.trim() })
      setForm(emptyForm)
      setEditing(false)
      setMessage('تم حفظ عنوان التوصيل في حسابك.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'حدث خطأ أثناء حفظ العنوان')
    } finally {
      setSaving(false)
    }
  }

  async function deleteAddress(id: string) {
    if (!window.confirm('هل تريد حذف عنوان التوصيل هذا؟')) return
    try {
      const response = await fetch(`/api/customer-addresses?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
      const data = await response.json() as { error?: string }
      if (!response.ok) throw new Error(data.error || 'تعذر حذف العنوان')
      await loadAddresses()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر حذف العنوان')
    }
  }

  return (
    <main className="boox-shell min-h-[75vh] py-10 sm:py-14" dir="rtl">
      <div className="mx-auto max-w-5xl px-4">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black tracking-[.2em] text-violet-400">BOOX STORE / MY ACCOUNT</p>
            <h1 className="mt-3 text-3xl font-black sm:text-4xl">حسابي الشخصي</h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">بياناتك وعناوين التوصيل في مكان واحد.</p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-4 py-2 text-xs font-bold text-emerald-500">
            <ShieldCheck size={16} /> جلسة عميل محمية
          </div>
        </div>

        <section className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
          <div className="h-fit rounded-3xl border border-white/10 bg-[var(--bg-card)] p-6">
            <h2 className="text-lg font-black">الملف الشخصي</h2>
            <div className="mt-5 grid gap-4">
              <label className="grid gap-2 text-sm font-semibold">الاسم
                <input value={customer.name} onChange={event => saveCustomer({ name: event.target.value })} maxLength={120} className="rounded-xl border border-white/15 bg-transparent px-4 py-3 outline-none focus:border-violet-400" placeholder="اسم العميل" />
              </label>
              <label className="grid gap-2 text-sm font-semibold">رقم الهاتف
                <input value={customer.phone} onChange={event => saveCustomer({ phone: event.target.value })} type="tel" autoComplete="tel" maxLength={30} className="rounded-xl border border-white/15 bg-transparent px-4 py-3 outline-none focus:border-violet-400" placeholder="01xxxxxxxxx" />
              </label>
              <p className="text-xs leading-6 text-[var(--text-muted)]">يتم حفظ بيانات الملف على جلسة هذا المتصفح. لا تعتبر هذه الصفحة بديلاً عن تسجيل دخول موثق بحساب وكلمة مرور.</p>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[var(--bg-card)] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black">عناوين التوصيل</h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">حدد موقعك تلقائياً ثم راجع تفاصيل العنوان.</p>
              </div>
              {!editing && <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-2 rounded-full bg-violet-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-400"><Plus size={17} /> إضافة عنوان</button>}
            </div>

            {message && <p role="status" className="mt-5 rounded-2xl border border-violet-400/20 bg-violet-400/5 px-4 py-3 text-sm leading-7 text-[var(--text-primary)]">{message}</p>}

            {editing && (
              <form onSubmit={saveAddress} className="mt-6 grid gap-4">
                <button type="button" onClick={detectLocation} disabled={locating} className="flex min-h-14 items-center justify-center gap-3 rounded-2xl border border-violet-400/40 bg-violet-500/10 px-4 py-3 text-sm font-black text-violet-300 transition hover:bg-violet-500/15 disabled:opacity-60">
                  {locating ? <LoaderCircle className="animate-spin" size={19} /> : <Crosshair size={19} />}
                  {locating ? 'جارٍ تحديد موقعك بدقة…' : 'حدد موقعي تلقائياً'}
                </button>
                {locationAccuracy !== null && <p className="text-xs text-[var(--text-muted)]">دقة GPS المعلنة من الجهاز: نحو {Math.round(locationAccuracy)} متر. قد تختلف الدقة حسب الهاتف والمباني.</p>}
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm font-semibold">اسم العنوان
                    <select value={form.label} onChange={event => update('label', event.target.value)} className="rounded-xl border border-white/15 bg-[var(--bg-card)] px-3 py-3"><option>المنزل</option><option>العمل</option><option>عنوان آخر</option></select>
                  </label>
                  <label className="grid gap-2 text-sm font-semibold">اسم المستلم
                    <input required maxLength={120} value={form.recipient_name} onChange={event => update('recipient_name', event.target.value)} className="rounded-xl border border-white/15 bg-transparent px-3 py-3" />
                  </label>
                  <label className="grid gap-2 text-sm font-semibold">رقم الهاتف
                    <input required type="tel" maxLength={30} value={form.recipient_phone} onChange={event => update('recipient_phone', event.target.value)} className="rounded-xl border border-white/15 bg-transparent px-3 py-3" />
                  </label>
                  <label className="grid gap-2 text-sm font-semibold">المدينة / المحافظة
                    <input required maxLength={120} value={form.city} onChange={event => update('city', event.target.value)} className="rounded-xl border border-white/15 bg-transparent px-3 py-3" />
                  </label>
                </div>
                <label className="grid gap-2 text-sm font-semibold">الشارع والمنطقة
                  <input required minLength={5} maxLength={500} value={form.address_line} onChange={event => update('address_line', event.target.value)} className="rounded-xl border border-white/15 bg-transparent px-3 py-3" placeholder="اسم الشارع والمنطقة" />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm font-semibold">الحي
                    <input maxLength={120} value={form.district} onChange={event => update('district', event.target.value)} className="rounded-xl border border-white/15 bg-transparent px-3 py-3" />
                  </label>
                  <label className="grid gap-2 text-sm font-semibold">علامة مميزة
                    <input maxLength={160} value={form.landmark} onChange={event => update('landmark', event.target.value)} className="rounded-xl border border-white/15 bg-transparent px-3 py-3" placeholder="بجوار…" />
                  </label>
                  <label className="grid gap-2 text-sm font-semibold">رقم المبنى
                    <input maxLength={80} value={form.building} onChange={event => update('building', event.target.value)} className="rounded-xl border border-white/15 bg-transparent px-3 py-3" />
                  </label>
                  <label className="grid gap-2 text-sm font-semibold">الدور / الشقة
                    <input maxLength={80} value={form.apartment} onChange={event => update('apartment', event.target.value)} className="rounded-xl border border-white/15 bg-transparent px-3 py-3" />
                  </label>
                </div>
                {form.latitude !== null && form.longitude !== null && <p className="flex items-center gap-2 text-xs text-emerald-500"><MapPin size={15} /> تم إرفاق إحداثيات الموقع مع العنوان.</p>}
                <div className="flex flex-wrap gap-3 pt-2">
                  <button disabled={saving} type="submit" className="rounded-full bg-violet-500 px-6 py-3 text-sm font-black text-white disabled:opacity-60">{saving ? 'جارٍ الحفظ…' : 'حفظ العنوان'}</button>
                  <button type="button" onClick={() => { setEditing(false); setForm(emptyForm) }} className="rounded-full border border-white/15 px-6 py-3 text-sm font-bold">إلغاء</button>
                </div>
              </form>
            )}

            <div className="mt-6 grid gap-3">
              {loading ? <p className="py-8 text-center text-sm text-[var(--text-muted)]">جارٍ تحميل العناوين…</p> : addresses.length === 0 && !editing ? (
                <div className="rounded-2xl border border-dashed border-white/15 px-5 py-10 text-center">
                  <MapPin className="mx-auto text-violet-400" size={28} />
                  <p className="mt-3 font-bold">لم تضف عنوان توصيل بعد</p>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">أضف عنوانك الأول لتسهيل الطلبات القادمة.</p>
                </div>
              ) : addresses.map(address => (
                <article key={address.id} className="rounded-2xl border border-white/10 bg-white/[.025] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-black">{address.label}</h3>
                        {address.is_default && <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-500">العنوان الافتراضي</span>}
                      </div>
                      <p className="mt-2 text-sm font-semibold">{address.recipient_name} · <span dir="ltr">{address.recipient_phone}</span></p>
                      <p className="mt-1 text-sm leading-7 text-[var(--text-muted)]">{[address.address_line, address.district, address.city, address.building && `مبنى ${address.building}`, address.apartment && `شقة ${address.apartment}`, address.landmark].filter(Boolean).join('، ')}</p>
                      {address.latitude !== null && address.longitude !== null && <a className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-violet-400" href={`https://www.openstreetmap.org/?mlat=${address.latitude}&mlon=${address.longitude}#map=18/${address.latitude}/${address.longitude}`} target="_blank" rel="noreferrer"><Navigation size={13} /> عرض الموقع المحفوظ</a>}
                    </div>
                    <button type="button" onClick={() => void deleteAddress(address.id)} aria-label="حذف العنوان" className="rounded-xl border border-red-500/20 p-2 text-red-400 hover:bg-red-500/10"><Trash2 size={17} /></button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
