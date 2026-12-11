'use client';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { useState } from 'react';
import { StorePageShell } from '@/components/store-page-shell';

const models = {
  '18-pro': { name: 'iPhone 18 Pro', colors: [{ id: 'black', ar: 'أسود', en: 'Black' }, { id: 'silver', ar: 'فضي', en: 'Silver' }, { id: 'glacier', ar: 'جليدي', en: 'Glacier' }, { id: 'burgundy', ar: 'برغندي', en: 'Burgundy' }] },
  '18-pro-max': { name: 'iPhone 18 Pro Max', colors: [{ id: 'black', ar: 'أسود', en: 'Black' }, { id: 'silver', ar: 'فضي', en: 'Silver' }, { id: 'glacier', ar: 'جليدي', en: 'Glacier' }, { id: 'burgundy', ar: 'برغندي', en: 'Burgundy' }] },
} as const;
type PhotoView = 'finish' | 'angle2' | 'angle3' | 'box';
const availableViews: Record<string, readonly PhotoView[]> = {
  '18-pro:black': ['finish', 'angle2', 'angle3', 'box'],
  '18-pro:silver': ['finish', 'angle2', 'angle3', 'box'],
  '18-pro:glacier': ['finish', 'angle2', 'angle3', 'box'],
  '18-pro:burgundy': ['finish', 'angle2', 'angle3', 'box'],
  '18-pro-max:black': ['finish', 'angle2', 'angle3', 'box'],
  '18-pro-max:silver': ['finish', 'angle2', 'angle3', 'box'],
  '18-pro-max:glacier': ['finish', 'angle2', 'angle3', 'box'],
  '18-pro-max:burgundy': ['finish', 'angle2', 'angle3', 'box'],
};
export default function ModelPage() {
  const params = useParams<{ model: string }>();
  const model = models[params.model as keyof typeof models];
  const [color, setColor] = useState('black');
  const [view, setView] = useState<PhotoView>('finish');
  const [english, setEnglish] = useState(false);
  if (!model) notFound();
  const key = `${params.model}:${color}`;
  const views = availableViews[key] ?? ['finish'];
  const selectedView = views.includes(view) ? view : 'finish';
  const base = `/images/iphone-official/iphone-${params.model}-${color}`;
  const src = `${base}-${selectedView}.${selectedView === 'finish' ? 'png' : 'jpg'}`;
  const selected = model.colors.find((item) => item.id === color) ?? model.colors[0];
  return <StorePageShell><main className="page-container model-layout"><div><p className="section-kicker">{english ? 'Choose your finish' : 'اختر اللون'}</p><h1>{model.name}</h1><div className="model-photo"><Image src={src} alt={`${model.name} ${english ? selected.en : selected.ar}`} fill priority sizes="(max-width:800px) 90vw, 55vw" /></div><div className="photo-views" aria-label={english ? 'Product photos' : 'صور المنتج'}>{views.map((choice) => { const image = `${base}-${choice}.${choice === 'finish' ? 'png' : 'jpg'}`; const label = choice === 'finish' ? (english ? 'Finish' : 'اللون') : choice === 'angle2' ? (english ? 'Angle' : 'زاوية') : choice === 'angle3' ? (english ? 'Angle 3' : 'زاوية 3') : (english ? 'Box' : 'العلبة'); return <button className="photo-thumb" key={choice} type="button" aria-label={label} aria-pressed={selectedView === choice} onClick={() => setView(choice)}><Image src={image} alt="" fill sizes="72px" /></button>; })}</div></div><aside className="model-info"><button className="text-link language-inline" type="button" onClick={() => setEnglish(!english)}>{english ? 'ع' : 'E'}</button><h2>{english ? selected.en : selected.ar}</h2><div className="color-options">{model.colors.map((item) => <button key={item.id} type="button" aria-label={english ? item.en : item.ar} aria-pressed={color === item.id} onClick={() => { setColor(item.id); setView('finish'); }}><span className={`color-swatch swatch-${item.id}`} /></button>)}</div><Link className="button button-gradient" href={`/products?model=${params.model}`}>{english ? 'View devices' : 'عرض الأجهزة'}</Link></aside></main></StorePageShell>;
}
