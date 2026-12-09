import { CheckoutForm } from '@/components/checkout-form';
import { StorePageShell } from '@/components/store-page-shell';
import { queryOne } from '@/lib/db';
import { ProductActions } from '@/components/product-actions';

export const dynamic = 'force-dynamic';
interface CheckoutProduct { id: string; name: string; name_ar: string | null; model: string; price: string | null; price_hidden: boolean; price_on_inquiry: boolean; is_available: boolean }
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ productId?: string }> }) {
  const { productId } = await searchParams;
  const product = productId && /^[0-9a-f-]{36}$/i.test(productId) ? await queryOne<CheckoutProduct>(`SELECT id, name, name_ar, model, price::text, price_hidden, price_on_inquiry, is_available FROM public.products WHERE id = $1 AND is_visible = TRUE LIMIT 1`, [productId]) : null;
  return <StorePageShell><main className="page-container narrow-page"><p className="section-kicker">BOOX STORE</p><h1>إتمام الطلب</h1>{product?.is_available && product.price !== null && !product.price_hidden && !product.price_on_inquiry ? <><p>{product.name_ar ?? product.name} · <span className="price">{Number(product.price).toLocaleString()}</span></p><CheckoutForm productId={product.id} /></> : product ? <><p>{product.name_ar ?? product.name}</p><p>يمكنك طلب التنبيه عند توفر المنتج.</p><ProductActions productId={product.id} available={false} purchasable={false} /></> : <p>تعذر العثور على المنتج.</p>}</main></StorePageShell>;
}
