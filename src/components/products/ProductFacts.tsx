'use client'

import { Battery, CheckCircle2, Cpu, HardDrive, Palette, Radio, ShieldCheck, Smartphone, Network, Monitor } from 'lucide-react'
import type { Product } from '@/types/database'
import { getConditionLabel } from '@/lib/products'

export default function ProductFacts({ product: p, english: en }: { product: Product; english: boolean }) {
  const rows = [
    { icon: Smartphone, label: en ? 'Model' : 'الموديل', value: p.device_model || p.model },
    { icon: HardDrive, label: en ? 'Storage' : 'السعة', value: p.storage_size || p.storage },
    { icon: Palette, label: en ? 'Colour' : 'اللون', value: p.color },
    { icon: CheckCircle2, label: en ? 'Condition' : 'حالة الجهاز', value: p.condition ? (en ? ({ new: 'New', like_new: 'Like new', good: 'Good', fair: 'Fair' }[p.condition]) : getConditionLabel(p.condition)) : null },
    { icon: Battery, label: en ? 'Battery health' : 'صحة البطارية', value: typeof p.battery_health === 'number' && p.battery_health > 0 ? p.battery_health + '%' : null },
    { icon: Radio, label: en ? 'Network' : 'الشبكة', value: p.network === 'unlocked' ? (en ? 'Unlocked' : 'كل الشبكات') : p.network },
    { icon: ShieldCheck, label: en ? 'Warranty' : 'الضمان', value: p.warranty_days ? p.warranty_days + (en ? ' days' : ' يوم') : null },
    { icon: Cpu, label: en ? 'Processor' : 'المعالج', value: p.processor },
    { icon: Network, label: 'SIM', value: p.sim_type },
    { icon: Monitor, label: en ? 'Screen' : 'الشاشة', value: p.screen_size },
  ].filter(row => Boolean(row.value))
  return <section className="boox-facts" aria-label={en ? 'Device details' : 'تفاصيل الجهاز'}>
    <div className="boox-facts-heading">
      <div><span className="boox-facts-kicker">BOOX / DETAILS</span>
      <h2>{en ? 'Device details' : 'تفاصيل الجهاز'}</h2></div>
      <span className="boox-facts-count">{rows.length} {en ? 'details' : 'تفاصيل'}</span>
    </div>
    <dl className="boox-facts-grid">{rows.map(({ icon: Icon, label, value }) => <div className="boox-fact" key={label}>
      <span className="boox-fact-icon" aria-hidden="true"><Icon size={21} strokeWidth={1.7} /></span>
      <div><dt>{label}</dt><dd dir="auto">{value}</dd></div>
    </div>)}</dl>
  </section>
}
