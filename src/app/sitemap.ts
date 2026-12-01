import type { MetadataRoute } from 'next';
import { getVisibleProductsForSitemap } from '@/lib/supabase/queries';

// The sitemap is rendered per request, never prerendered at build, so the
// build passes with no env vars set (repo AGENTS.md build rule). The DB
// client is created lazily inside the query layer on first use.
export const dynamic = 'force-dynamic';

const BASE_URL = 'https://booxstore.dev';

const STATIC_ROUTES: {
  path: string;
  changeFrequency: 'daily' | 'weekly' | 'monthly';
  priority: number;
}[] = [
  { path: '/', changeFrequency: 'daily', priority: 1 },
  { path: '/products', changeFrequency: 'daily', priority: 0.9 },
  { path: '/services', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/compare', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/support', changeFrequency: 'monthly', priority: 0.6 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${BASE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  // Dynamic product URLs — only products the owner marked visible AND
  // available. Hidden or unavailable products never become sitemap URLs.
  // If the database is unreachable at request time, the sitemap still
  // serves the static routes instead of failing outright.
  let products: { id: string; slug: string; updated_at: string }[] = [];
  try {
    products = await getVisibleProductsForSitemap();
  } catch {
    products = [];
  }

  for (const product of products) {
    entries.push({
      url: `${BASE_URL}/products/${product.slug}`,
      lastModified: new Date(product.updated_at),
      changeFrequency: 'weekly',
      priority: 0.8,
    });
  }

  return entries;
}
