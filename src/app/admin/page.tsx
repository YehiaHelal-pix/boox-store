'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Package, Layers, MessagesSquare, Activity, ArrowUpLeft, Wallet, ImagePlus, Settings2, RefreshCw } from 'lucide-react'

type Stats = { total_products: number; active_products: number; pending_orders: number; total_orders: number; completed_orders: number }
const metrics = [
  { key: 'total_products', label: 'إجمالي المنتجات', icon: Package },
  { key: 'pending_orders', label: 'طلبات بانتظار الإجراء', icon: MessagesSquare },
  { key: 'total_orders', label: 'إجمالي الطلبات', icon: Layers },
  { key: 'completed_orders', label: 'الطلبات المكتملة', icon: Activity },
] as const
const actions = [
  { href: '/admin/products/new', title: 'إضافة منتج', detail: 'أدخل تفاصيل الجهاز وصوره', icon: ImagePlus },
  { href: '/admin/leads', title: 'طلبات العملاء', detail: 'راجع الاستفسارات وتابع الردود', icon: MessagesSquare },
  { href: '/admin/support', title: 'رسائل خدمة العملاء', detail: 'المحادثات التلقائية واللي محتاجة ردك', icon: MessagesSquare },
  { href: '/admin/dashboard', title: 'الطلبات والصيانة', detail: 'طلبات الشراء والصيانة والاستبدال', icon: Package },
  { href: '/admin/accounts', title: 'الحسابات', detail: 'افتح حسابات وفواتير المتجر', icon: Wallet },
  { href: '/admin/categories', title: 'التصنيفات', detail: 'نظّم أقسام المنتجات', icon: Settings2 },
]

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/dashboard/stats', { cache: 'no-store', signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error('load'); return r.json() as Promise<Stats> })
      .then(data => { if (!controller.signal.aborted) setStats(data) })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [revision])
  return <div className="admin-overview" dir="rtl">
    <div className="admin-overview-heading">
      <div><p className="adm-eyebrow">Boox Admin</p><h1>نظرة عامة</h1><p className="admin-muted">ملخص أداء المتجر والإجراءات التي تحتاج متابعتك.</p></div>
      <button className="admin-refresh" type="button" onClick={() => { setError(false); setStats(null); setRevision(v => v + 1) }}><RefreshCw size={17}/> تحديث</button>
    </div>
    {error && <p className="adm-error" role="alert">تعذر تحميل الإحصاءات. اضغط تحديث للمحاولة مرة أخرى.</p>}
    {!stats && !error && <div className="adm-skeleton" aria-label="جارٍ تحميل الإحصاءات"><i/><i/><i/></div>}
    <div className="admin-metrics">
      {metrics.map(({key,label,icon:Icon}) => <div className="admin-metric" key={key}>
        <span className="admin-metric-icon"><Icon size={23}/></span>
        <p className="admin-muted">{label}</p><strong>{stats && typeof stats[key] === 'number' ? stats[key].toLocaleString('ar-EG') : '—'}</strong>
      </div>)}
    </div>
    <section className="admin-surface"><h2>إجراءات سريعة</h2><div className="admin-actions">
      {actions.map(({href,title,detail,icon:Icon}) => <Link key={href} href={href} className="admin-action"><span className="admin-action-icon"><Icon size={22}/></span><span><b>{title}</b><small>{detail}</small></span><ArrowUpLeft size={18}/></Link>)}
    </div></section>
  </div>
}
