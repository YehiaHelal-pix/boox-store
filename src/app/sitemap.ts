import type { MetadataRoute } from 'next';
import { getVisibleProductsForSitemap } from '@/lib/supabase/queries';
import { canonicalModelKey, MODEL_CATALOG } from '@/lib/model-catalog';
import { fetchHiddenModelKeys } from '@/lib/hidden-models';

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
  { path: '/maintenance', changeFrequency: 'weekly', priority: 0.9 },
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

  const seen = new Set(entries.map((entry) => entry.url));

  // One canonical model page per catalog model, exactly once. The
  // 18 Pro showcase lives at /iphone/18-pro(-max); every other model
  // at /iphone/iphone-<...>. Owner-hidden models are omitted when
  // the database can be read.
  let hiddenKeys: string[] = [];
  try {
    hiddenKeys = await fetchHiddenModelKeys();
  } catch {
    hiddenKeys = [];
  }
  for (const entry of MODEL_CATALOG) {
    if (hiddenKeys.includes(canonicalModelKey(entry.name))) continue;
    const path =
      entry.slug === 'iphone-18-pro'
        ? '/iphone/18-pro'
        : entry.slug === 'iphone-18-pro-max'
          ? '/iphone/18-pro-max'
          : `/iphone/${entry.slug}`;
    const url = `${BASE_URL}${path}`;
    if (seen.has(url)) continue;
    seen.add(url);
    entries.push({
      url,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    });
  }

  for (const product of products) {
    // Seeded placeholders are already covered by their model page.
    if (product.slug.startsWith('model-')) continue;
    const url = `${BASE_URL}/products/${product.slug}`;
    if (seen.has(url)) continue;
    seen.add(url);
    entries.push({
      url,
      lastModified: new Date(product.updated_at),
      changeFrequency: 'weekly',
      priority: 0.8,
    });
  }

  return entries;
}
