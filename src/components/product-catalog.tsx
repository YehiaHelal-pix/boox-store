'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ProductRow } from '@/types/database';

interface Props { products: ProductRow[]; initialCursor: string | null; english: boolean }
export function ProductCatalog({ products, initialCursor, english }: Props) {
  const [term, setTerm] = useState('');
  const [condition, setCondition] = useState('all');
  const [items, setItems] = useState(products);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [exiting, setExiting] = useState<ProductRow[]>([]);
  const grid = useRef<HTMLDivElement>(null);
  const firstRects = useRef(new Map<string, DOMRect>());
  const cardNodes = useRef(new Map<string, HTMLAnchorElement>());
  const previousIds = useRef(new Set<string>());
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prices = items.map((product) => product.price === null ? null : Number(product.price)).filter((price): price is number => price !== null && Number.isFinite(price));
  const maxPrice = prices.length ? Math.max(...prices) : 0;
  const [ceiling, setCeiling] = useState(maxPrice);
  const filtered = useMemo(() => items.filter((product) => {
    const match = `${product.name} ${product.name_ar ?? ''} ${product.model}`.toLocaleLowerCase().includes(term.toLocaleLowerCase());
    const value = product.price === null ? null : Number(product.price);
    return match && (condition === 'all' || product.condition === condition) && (value === null || value <= ceiling);
  }), [items, term, condition, ceiling]);
  function beginFilterChange(nextTerm: string, nextCondition: string, nextCeiling: number) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) {
      firstRects.current.clear();
      for (const [id, node] of cardNodes.current) firstRects.current.set(id, node.getBoundingClientRect());
      const nextIds = new Set(items.filter((product) => {
        const match = `${product.name} ${product.name_ar ?? ''} ${product.model}`.toLocaleLowerCase().includes(nextTerm.toLocaleLowerCase());
        const value = product.price === null ? null : Number(product.price);
        return match && (nextCondition === 'all' || product.condition === nextCondition) && (value === null || value <= nextCeiling);
      }).map((product) => product.id));
      const currentlyVisible = items.filter((product) => previousIds.current.has(product.id));
      setExiting(currentlyVisible.filter((product) => !nextIds.has(product.id)));
      if (exitTimer.current) clearTimeout(exitTimer.current);
      exitTimer.current = setTimeout(() => setExiting([]), 340);
    } else {
      firstRects.current.clear();
      setExiting([]);
    }
    setTerm(nextTerm);
    setCondition(nextCondition);
    setCeiling(nextCeiling);
  }
  useLayoutEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nextIds = new Set(filtered.map((product) => product.id));
    if (!reduceMotion) {
      for (const product of filtered) {
        const node = cardNodes.current.get(product.id);
        if (!node) continue;
        const first = firstRects.current.get(product.id);
        if (first) {
          const last = node.getBoundingClientRect();
          const dx = first.left - last.left;
          const dy = first.top - last.top;
          const sx = last.width ? first.width / last.width : 1;
          const sy = last.height ? first.height / last.height : 1;
          if (dx || dy || sx !== 1 || sy !== 1) {
            node.style.transition = 'none';
            node.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
            requestAnimationFrame(() => {
              node.style.transition = 'transform 320ms cubic-bezier(.2,.7,.2,1), opacity 220ms ease';
              node.style.transform = '';
              node.style.opacity = '';
            });
          }
        } else if (!previousIds.current.has(product.id)) {
          node.style.opacity = '0';
          node.style.transform = 'scale(.96)';
          requestAnimationFrame(() => requestAnimationFrame(() => {
            node.style.transition = 'transform 280ms cubic-bezier(.2,.7,.2,1), opacity 220ms ease';
            node.style.opacity = '';
            node.style.transform = '';
          }));
        }
      }
    }
    previousIds.current = nextIds;
    firstRects.current.clear();
  }, [filtered]);
  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/products?limit=24&cursor=${encodeURIComponent(cursor)}`);
      const data: unknown = await response.json();
      if (!response.ok || !data || typeof data !== 'object' || !('products' in data) || !Array.isArray(data.products) || !('nextCursor' in data)) return;
      setItems((current) => [...current, ...data.products as ProductRow[]]);
      setCursor(typeof data.nextCursor === 'string' ? data.nextCursor : null);
    } finally { setLoading(false); }
  }
  return <>
    <div className="catalog-controls">
      <label>{english ? 'Search' : 'بحث'}<input value={term} onChange={(event) => beginFilterChange(event.target.value, condition, ceiling)} /></label>
      <label>{english ? 'Condition' : 'الحالة'}<select value={condition} onChange={(event) => beginFilterChange(term, event.target.value, ceiling)}><option value="all">{english ? 'All' : 'الكل'}</option><option value="new">{english ? 'New' : 'جديد'}</option><option value="like_new">{english ? 'Like new' : 'كسر زيرو'}</option></select></label>
      {prices.length > 0 && <label>{english ? 'Maximum price' : 'الحد الأقصى للسعر'}<input aria-label={english ? 'Maximum price' : 'الحد الأقصى للسعر'} type="range" min={0} max={maxPrice} value={Math.min(ceiling, maxPrice)} onChange={(event) => beginFilterChange(term, condition, Number(event.target.value))} /><span className="price">{ceiling.toLocaleString()}</span></label>}
    </div>
    <p className="catalog-count" key={filtered.length} aria-live="polite">{filtered.length} {english ? 'products' : 'منتجات'}</p>
    <div className="catalog-grid" ref={grid}>
      {[...filtered, ...exiting.filter((product) => !filtered.some((visible) => visible.id === product.id))].map((product, index) => {
        const isExiting = !filtered.some((visible) => visible.id === product.id);
        return <Link ref={(node) => { if (node) cardNodes.current.set(product.id, node); else cardNodes.current.delete(product.id); }} href={`/products/${product.id}`} className={`catalog-card ${!product.is_available ? 'is-unavailable' : ''} ${isExiting ? 'is-filter-exiting' : ''}`} key={product.id} aria-hidden={isExiting} tabIndex={isExiting ? -1 : undefined} style={{ '--card-index': index } as React.CSSProperties} aria-label={!product.is_available ? (english ? `${product.name}, join availability list` : `${product.name}، نبّهني لما يتوفر`) : product.name}>
        <div className="catalog-image">{product.image_url && <Image src={product.image_url} alt={product.name_ar ?? product.name} fill sizes="(max-width:700px) 45vw, 25vw" />}</div>
        <p>{product.model}</p><h2>{english ? product.name : product.name_ar ?? product.name}</h2>
        {product.condition === 'like_new' ? <span>{english ? 'Request a quote' : 'اطلب عرض سعر'}</span> : product.price !== null && !product.price_hidden ? <strong className="price">{Number(product.price).toLocaleString()}</strong> : null}
      </Link>;
      })}
    </div>
    {cursor && <button className="button button-light load-more" type="button" onClick={loadMore} disabled={loading}>{loading ? 'جارٍ التحميل' : (english ? 'Load more' : 'عرض المزيد')}</button>}
  </>;
}
