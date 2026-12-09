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
type PhotoView = 'finish' | 'angle2' | 'box';
export default function ModelPage() {
  const params = useParams<{ model: string }>();
  const model = models[params.model as keyof typeof models];
  const [color, setColor] = useState('black');
  const [view, setView] = useState<PhotoView>('finish');
  const [english, setEnglish] = useState(false);
  if (!model) notFound();
  const base = `/images/iphone-official/iphone-${params.model.replaceAll('-', '-')}-${color}`;
  const src = `${base}-${view}.${view === 'finish' ? 'png' : 'jpg'}`;
  const selected = model.colors.find((item) => item.id === color) ?? model.colors[0];
  return <StorePageShell><main className="page-container model-layout"><div><p className="section-kicker">{english ? 'Choose your finish' : 'اختر اللون'}</p><h1>{model.name}</h1><div className="model-photo"><Image src={src} alt={`${model.name} ${english ? selected.en : selected.ar}`} fill priority sizes="(max-width:800px) 90vw, 55vw" /></div><div className="photo-views">{(['finish', 'angle2', 'box'] as const).map((choice) => <button key={choice} type="button" aria-pressed={view === choice} onClick={() => setView(choice)}>{choice === 'finish' ? (english ? 'Finish' : 'اللون') : choice === 'angle2' ? (english ? 'Angle' : 'زاوية') : (english ? 'Box' : 'العلبة')}</button>)}</div></div><aside><button className="text-link language-inline" type="button" onClick={() => setEnglish(!english)}>{english ? 'ع' : 'E'}</button><h2>{english ? selected.en : selected.ar}</h2><div className="color-options">{model.colors.map((item) => <button key={item.id} type="button" aria-label={english ? item.en : item.ar} aria-pressed={color === item.id} onClick={() => { setColor(item.id); setView('finish'); }}><span className={`color-swatch swatch-${item.id}`} /></button>)}</div><p>{english ? 'Price and availability are set by the store.' : 'السعر والتوفر يحددهما المتجر.'}</p><Link className="button button-light" href={`/products?model=${params.model}`}>{english ? 'View devices' : 'عرض الأجهزة'}</Link></aside></main></StorePageShell>;
}
