import { ProductCatalog } from '@/components/product-catalog';
import { StorePageShell } from '@/components/store-page-shell';
import { getVisibleProducts, makeProductCursor } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export default async function ProductsPage() {
  const fetched = await getVisibleProducts({ limit: 25 });
  const products = fetched.slice(0, 24);
  const cursor = fetched.length > 24 ? makeProductCursor(products[products.length - 1]) : null;
  return <StorePageShell><main className="page-container"><p className="section-kicker">BOOX STORE</p><h1>الأجهزة</h1><ProductCatalog products={products} initialCursor={cursor} english={false} /></main></StorePageShell>;
}
