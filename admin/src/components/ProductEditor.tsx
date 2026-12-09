'use client';
import { useState } from 'react';
import type { ProductRow } from '@/types/database';
const textFields = [
  'name',
  'name_ar',
  'slug',
  'description',
  'model',
  'storage',
  'color',
  'color_hex',
  'image_url',
  'category_id',
] as const;
const boolFields = [
  'price_on_inquiry',
  'price_hidden',
  'is_available',
  'is_visible',
  'is_featured',
  'show_tax_value',
  'is_tax_exempt',
] as const;
const numFields = [
  'price',
  'original_price',
  'discount_percentage',
  'stock_quantity',
  'warranty_days',
  'tax_value',
] as const;
export function ProductEditor({ product }: { product?: ProductRow }) {
  const [message, setMessage] = useState('');
  const initial: Record<string, unknown> = {
    condition: 'new',
    stock_quantity: 0,
    is_available: true,
    is_visible: false,
    is_featured: false,
    price_on_inquiry: false,
    price_hidden: false,
    show_tax_value: false,
    is_tax_exempt: false,
    has_tax: false,
    ...product,
  };
  async function save(form: FormData) {
    const body: Record<string, unknown> = {};
    for (const k of textFields) body[k] = String(form.get(k) || '');
    for (const k of numFields) {
      const val = String(form.get(k) || '');
      body[k] = val === '' ? null : Number(val);
    }
    for (const k of boolFields) body[k] = form.get(k) === 'on';
    body.condition = String(form.get('condition'));
    body.has_tax = form.get('has_tax') === 'on';
    const r = await fetch(
      product ? `/api/admin/products/${product.id}` : '/api/admin/products',
      {
        method: product ? 'PUT' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    setMessage(
      r.ok ? 'تم حفظ المنتج.' : 'تعذر حفظ المنتج. راجع البيانات والرابط.',
    );
  }
  return (
    <form action={save} className="panel">
      {textFields.map((k) => (
        <label key={k}>
          {k}
          <input name={k} defaultValue={String(initial[k] ?? '')} />
        </label>
      ))}
      <label>
        condition
        <select name="condition" defaultValue={String(initial.condition)}>
          <option value="new">جديد</option>
          <option value="like_new">كسر زيرو</option>
        </select>
      </label>
      {numFields.map((k) => (
        <label key={k}>
          {k}
          <input
            type="number"
            step="any"
            name={k}
            defaultValue={initial[k] == null ? '' : String(initial[k])}
          />
        </label>
      ))}
      {boolFields.map((k) => (
        <label key={k}>
          <input
            style={{ width: 'auto' }}
            type="checkbox"
            name={k}
            defaultChecked={Boolean(initial[k])}
          />
          {k}
        </label>
      ))}
      <label>
        <input
          style={{ width: 'auto' }}
          type="checkbox"
          name="has_tax"
          defaultChecked={Boolean(initial.has_tax)}
        />
        has_tax
      </label>
      <button>حفظ</button>
      <p aria-live="polite">{message}</p>
    </form>
  );
}
