import type { MetadataRoute } from 'next';
import { query } from '@/lib/db';

const siteUrl = 'https://booxstore.dev';

const staticPaths = [
  '/',
  '/products',
  '/iphone/18-pro',
  '/iphone/18-pro-max',
  '/services',
  '/support',
  '/auth/sign-in',
  '/auth/sign-up',
  '/checkout',
  '/orders/track',
] as const;

interface SitemapProduct { id: string }

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = staticPaths.map((path) => ({ url: `${siteUrl}${path}` }));
  if (!process.env.DATABASE_URL?.trim()) return staticEntries;

  try {
    // Product detail pages resolve the UUID in [id], not the product slug.
    const products = await query<SitemapProduct>(
      'SELECT id FROM public.products WHERE is_visible = TRUE ORDER BY id',
    );
    return [...staticEntries, ...products.map(({ id }) => ({ url: `${siteUrl}/products/${id}` }))];
  } catch {
    // Sitemap generation must still work when the catalog database is unavailable.
    return staticEntries;
  }
}
