'use client'
import { useState, useEffect, useCallback } from 'react'
import { Search, Clock, CheckCircle, PenTool, RefreshCcw } from 'lucide-react'

// A trade-in or maintenance request as the tracking UI renders it.
// `issue` / `device_type` come from /api/track, which maps them from
// issue_description / device_model (those columns do not exist).
interface TrackedRequest {
    id: string
    status: string
    device_model: string
    desired_model?: string | null
    device_condition?: string | null
    battery_health?: number | null
    issue?: string
    device_type?: string
    admin_reply?: string | null
    reply_at?: string | null
    created_at: string
}

export default function TrackingSection({ type }: { type: 'trade' | 'maintenance' }) {
    const [phone, setPhone] = useState('')
    const [requests, setRequests] = useState<TrackedRequest[]>([])
    const [loading, setLoading] = useState(false)
    const [hasSearched, setHasSearched] = useState(false)

    const fetchRequests = useCallback(async (showLoading = true) => {
        if (!phone) return
        if (showLoading) setLoading(true)
        try {
            const response = await fetch(`/api/track?type=${type}&phone=${encodeURIComponent(phone)}`)
            const data = (await response.json()) as TrackedRequest[]
            setRequests(Array.isArray(data) ? data : [])
            setHasSearched(true)
        } catch {
            setRequests([])
            setHasSearched(true)
        } finally {
            if (showLoading) setLoading(false)
        }
    }, [phone, type])

    // Reuse the existing tracking API and refresh while the customer is
    // looking at the request; refresh immediately when the tab returns.
    useEffect(() => {
        if (!hasSearched || !phone) return
        const refreshWhenVisible = () => {
            if (document.visibilityState === 'visible') void fetchRequests(false)
        }
        const timer = setInterval(refreshWhenVisible, 5000)
        document.addEventListener('visibilitychange', refreshWhenVisible)
        return () => {
            clearInterval(timer)
            document.removeEventListener('visibilitychange', refreshWhenVisible)
        }
    }, [hasSearched, phone, fetchRequests])

    return (
        <div className="mt-12 w-full max-w-3xl mx-auto glass rounded-[2rem] p-8 border border-white/5 shadow-2xl">
            <h2 className="text-2xl font-black text-white mb-6 text-center">تتبع طلبك</h2>
            <div className="flex gap-4">
                <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="أدخل رقم هاتفك (مثال: 01xxxxxxxxx)"
                    className="flex-grow bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 text-white focus:border-[var(--neon-cyan)] outline-none transition-colors"
                />
                <button
                    onClick={() => void fetchRequests()}
                    disabled={loading || !phone}
                    className="bg-[var(--neon)] text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
                >
                    {loading ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Search size={18} /> تتبع الطلب</>}
                </button>
            </div>

            {hasSearched && (
                <div className="mt-8 flex flex-col gap-4">
                    {requests.length === 0 ? (
                        <p className="text-center text-gray-500 py-6">لا توجد طلبات مسجلة بهذا الرقم.</p>
                    ) : (
                        requests.map(req => (
                            <div key={req.id} className="bg-white/5 rounded-2xl p-6 border border-white/10 relative overflow-hidden">
                                {req.status === 'completed' && <div className="absolute top-0 right-0 w-1.5 h-full bg-green-500" />}
                                {req.status === 'in_progress' && <div className="absolute top-0 right-0 w-1.5 h-full bg-blue-500" />}
                                {req.status === 'pending' && <div className="absolute top-0 right-0 w-1.5 h-full bg-amber-500" />}

                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                                            {type === 'trade' ? <RefreshCcw size={20} className="text-white" /> : <PenTool size={20} className="text-white" />}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-white mb-0.5">{type === 'trade' ? `${req.device_model} ← ${req.desired_model}` : `${req.device_type} ${req.device_model}`}</h3>
                                            <p className="text-xs text-gray-400 font-mono">{new Date(req.created_at).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                                        </div>
                                    </div>
                                    <div>
                                        {req.status === 'completed' && <span className="bg-green-500/10 text-green-400 px-3 py-1 text-xs rounded-full border border-green-500/20 font-bold flex items-center gap-1"><CheckCircle size={12} /> مكتمل</span>}
                                        {req.status === 'in_progress' && <span className="bg-blue-500/10 text-blue-400 px-3 py-1 text-xs rounded-full border border-blue-500/20 font-bold flex items-center gap-1"><Clock size={12} /> قيد المعالجة</span>}
                                        {req.status === 'pending' && <span className="bg-amber-500/10 text-amber-400 px-3 py-1 text-xs rounded-full border border-amber-500/20 font-bold flex items-center gap-1"><Clock size={12} /> قيد المراجعة</span>}
                                    </div>
                                </div>
                                {type === 'trade' && (
                                    <div className="text-sm text-gray-300 mb-4 bg-black/20 p-3 rounded-lg">الحالة: {req.device_condition} | البطارية: {req.battery_health}%</div>
                                )}
                                {type === 'maintenance' && (
                                    <div className="text-sm text-gray-300 mb-4 bg-black/20 p-3 rounded-lg leading-relaxed">المشكلة: {req.issue}</div>
                                )}

                                {req.admin_reply && (
                                    <div className="mt-4 bg-green-500/10 border border-green-500/20 rounded-xl p-5 relative">
                                        <div className="absolute -top-3 right-5 bg-[#11111a] px-2 text-green-400 text-xs font-bold border border-green-500/20 rounded-full">رد الإدارة</div>
                                        <p className="text-white text-sm whitespace-pre-line leading-relaxed">{req.admin_reply}</p>
                                        <p className="text-[10px] text-gray-500 mt-2 font-mono text-left" dir="ltr">{req.reply_at ? new Date(req.reply_at).toLocaleString('en-US') : ''}</p>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    )
}
