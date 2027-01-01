'use client'
import { useRef, useState } from 'react'
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, CheckCircle2, Database, ExternalLink, RefreshCw, ShieldAlert, WalletCards, WifiOff } from 'lucide-react'

type LegacyAccountsWindow = Window & { exportDataAsJSON?: () => void; triggerManualSync?: () => Promise<void> | void }

export default function AccountsPage() {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [frameReady, setFrameReady] = useState(false)
  const [lastAction, setLastAction] = useState<string | null>(null)
  function getLegacyWindow() { return frameRef.current?.contentWindow as LegacyAccountsWindow | null | undefined }

  function exportBackup() {
    const legacy = getLegacyWindow()
    if (!legacy?.exportDataAsJSON) { setLastAction('انتظر اكتمال تحميل نظام الحسابات أولاً.'); return }
    legacy.exportDataAsJSON()
    setLastAction('تم طلب تصدير نسخة JSON الاحتياطية من بيانات هذا المتصفح.')
  }
  function importBackup() {
    const input = getLegacyWindow()?.document.getElementById('import-db-file') as HTMLInputElement | null | undefined
    if (!input) { setLastAction('تعذر فتح أداة الاستيراد. أعد تحميل النظام وحاول مرة أخرى.'); return }
    input.click()
  }
  async function refreshLocalData() {
    const legacy = getLegacyWindow()
    if (!legacy?.triggerManualSync) { setLastAction('انتظر اكتمال تحميل نظام الحسابات أولاً.'); return }
    try { await legacy.triggerManualSync(); setLastAction('اكتمل تحديث العرض من البيانات المحلية الحالية.') }
    catch { setLastAction('تعذر تحديث البيانات المحلية. راجع حالة النظام داخل التطبيق.') }
  }

  return (
    <div dir="rtl" className="space-y-5">
      <header className="relative overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#0d1420] p-5 sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-cyan-400/[0.09] blur-[85px]" />
        <div className="relative flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-300/[0.06] px-3 py-1.5 text-[10px] font-bold text-cyan-200"><WalletCards size={13} /> مركز الحسابات والعمليات المالية</div>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">حسابات المحل والفواتير</h1>
            <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-400 sm:text-sm">إدارة المبيعات والمشتريات والعملاء والمخزون والأقساط من مساحة عمل واحدة.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void refreshLocalData()} disabled={!frameReady} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 text-xs font-bold text-slate-300 transition hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-40"><RefreshCw size={14} /> تحديث العرض</button>
            <button type="button" onClick={importBackup} disabled={!frameReady} className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 text-xs font-bold text-slate-300 transition hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-40"><ArrowUpFromLine size={14} /> استيراد نسخة</button>
            <button type="button" onClick={exportBackup} disabled={!frameReady} className="inline-flex h-10 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-xs font-extrabold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"><ArrowDownToLine size={14} /> نسخة احتياطية</button>
          </div>
        </div>
      </header>
      <section role="alert" className="grid gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[0.055] p-4 sm:grid-cols-[auto_1fr] sm:items-start sm:p-5">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-300/10 text-amber-200"><ShieldAlert size={19} /></div>
        <div>
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-extrabold text-amber-100">تنبيه مهم بشأن حفظ البيانات</h2><span className="rounded-full border border-amber-200/15 px-2 py-0.5 text-[9px] font-bold text-amber-200">وضع محلي فقط</span></div>
          <p className="mt-1.5 text-xs leading-6 text-amber-100/70">نظام الحسابات الحالي يحفظ البيانات داخل ذاكرة المتصفح (localStorage) على هذا الجهاز والمتصفح. لا توجد مزامنة سحابية أو ربط بقاعدة بيانات المتجر في هذا الجزء؛ لذلك قد لا تظهر البيانات على جهاز آخر، ومسح بيانات المتصفح قد يؤدي إلى فقدها.</p>
          <p className="mt-2 text-xs font-bold leading-6 text-amber-100">صدّر نسخة JSON دورياً واحتفظ بها في مكان آمن قبل تغيير الجهاز أو المتصفح.</p>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2 text-[11px] text-slate-500"><span className={`h-2 w-2 rounded-full ${frameReady ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.5)]' : 'animate-pulse bg-amber-400'}`} />{frameReady ? 'نظام الحسابات جاهز للاستخدام' : 'جارٍ تحميل نظام الحسابات...'}</div>
        <div className="flex items-center gap-2 text-[10px] text-slate-600"><WifiOff size={12} /> التخزين المحلي · لا توجد مزامنة سحابية</div>
      </div>
      {lastAction && <div role="status" className="flex items-center gap-2 rounded-xl border border-cyan-300/10 bg-cyan-300/[0.04] px-4 py-2.5 text-[11px] text-cyan-100/80"><CheckCircle2 size={14} />{lastAction}</div>}
      <section className="overflow-hidden rounded-[24px] border border-white/[0.08] bg-[#080d15] shadow-[0_24px_80px_rgba(0,0,0,.25)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-white/[0.018] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg border border-cyan-300/10 bg-cyan-300/[0.06] text-cyan-200"><Database size={15} /></span><div><p className="text-xs font-bold text-slate-200">تطبيق الحسابات والفواتير</p><p className="mt-0.5 text-[9px] text-slate-600">بيانات المتصفح الحالية · إصدار النظام الموروث</p></div></div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] px-2.5 py-1 text-[9px] font-semibold text-slate-500"><AlertTriangle size={11} /> لا تغلق الصفحة أثناء حفظ أو استيراد البيانات</span>
        </div>
        <div className="relative h-[min(78vh,1050px)] min-h-[680px] bg-[#0b1020] sm:h-[min(82vh,1150px)]">
          {!frameReady && <div className="absolute inset-0 z-10 grid place-items-center bg-[#0b1020]"><div className="text-center"><div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-cyan-200/20 border-t-cyan-200" /><p className="text-xs text-slate-400">يتم تجهيز مساحة الحسابات...</p></div></div>}
          <iframe ref={frameRef} src="/api/admin/accounts-html" onLoad={() => setFrameReady(true)} onError={() => { setFrameReady(false); setLastAction('تعذر تحميل تطبيق الحسابات. أعد تحميل الصفحة.') }} title="نظام حسابات وفواتير Boox Store" className="h-full w-full border-0 bg-transparent" allow="clipboard-read; clipboard-write" />
        </div>
      </section>
      <p className="flex items-start gap-2 px-1 text-[10px] leading-5 text-slate-600"><ExternalLink size={12} className="mt-0.5 shrink-0" /> أدوات النسخ والاستيراد تعمل على بيانات التطبيق المحلي فقط، ولا تنقلها إلى خادم أو قاعدة بيانات.</p>
    </div>
  )
}
