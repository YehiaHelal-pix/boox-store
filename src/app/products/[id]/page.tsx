import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProductActions } from '@/components/product-actions';
import { StorePageShell } from '@/components/store-page-shell';
import { queryOne } from '@/lib/db';
import type { ProductRow } from '@/types/database';

export const dynamic = 'force-dynamic';
interface ProductDetail extends ProductRow { description: string | null; storage: string | null; color: string | null }
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = /^[0-9a-f-]{36}$/i.test(id) ? await queryOne<ProductDetail>(`SELECT id, name, name_ar, slug, model, condition, image_url, price::text, price_on_inquiry, price_hidden, is_available, is_visible, display_order, created_at, updated_at, description, storage, color, has_tax, show_tax_value, is_tax_exempt, tax_value::text FROM public.products WHERE id = $1 AND is_visible = TRUE LIMIT 1`, [id]) : null;
  if (!product) notFound();
  const images = product.image_url ? [product.image_url] : [];
  const quoteOnly = product.condition === 'like_new' || (product.condition === 'new' && (product.price === null || product.price_hidden));
  return <StorePageShell><main className="page-container detail-layout"><div className={`detail-photo ${!product.is_available ? 'is-unavailable' : ''}`}>{images.map((image) => <Image key={image} src={image} alt={product.is_available ? product.name_ar ?? product.name : ''} fill sizes="(max-width:800px) 90vw, 50vw" priority />)}</div>{product.is_available ? <section className="detail-info"><p className="section-kicker">{product.model}</p><h1>{product.name_ar ?? product.name}</h1><div className="detail-chips">{product.condition && <span className="identity-chip">{product.condition === 'new' ? 'جديد' : 'كسر زيرو'}</span>}{product.storage && <span className="identity-chip">{product.storage}</span>}{product.color && <span className="identity-chip">{product.color}</span>}</div>{quoteOnly ? <p className="detail-quote-note">اطلب عرض سعر</p> : product.price !== null && !product.price_hidden ? <p className="price detail-price">{Number(product.price).toLocaleString()}</p> : null}{product.is_tax_exempt ? <p>معفى من الضريبة</p> : product.has_tax === true ? <p>يشمل الضريبة</p> : product.has_tax === false ? <p>الضريبة غير مشمولة</p> : null}{product.show_tax_value && product.tax_value !== null && product.tax_value !== undefined ? <p>قيمة الضريبة: {Number(product.tax_value).toLocaleString()}</p> : null}{product.description && <p>{product.description}</p>}<ProductActions productId={product.id} available={product.is_available} purchasable={product.condition === 'new' && product.price !== null && !product.price_hidden} quoteOnly={quoteOnly} /><Link className="text-link" href={`/iphone/${product.model.toLowerCase().includes('max') ? '18-pro-max' : '18-pro'}`}>استكشف ألوان iPhone</Link></section> : <ProductActions productId={product.id} available={false} purchasable={false} />}</main></StorePageShell>;
}
