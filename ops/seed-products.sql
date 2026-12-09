-- Boox Store — product seed for the NEW schema (neon/0001_init.sql).
-- Source: the shop's PUBLIC catalog at https://booxstore.dev (no credentials used).
-- Generated: 2026-12-09 (Africa/Cairo) by the public-catalog export retry.
-- Status: 0 PRODUCTS EXPORTED — see "Why zero rows" below. This file is a
-- record of the attempt, not a seed with data. Do NOT apply it expecting
-- products; re-run the export when the public API recovers, then replace
-- this file with the real rows.
--
-- Why zero rows (all checked 2026-12-09 ~16:15 EET):
--   1. GET https://booxstore.dev/api/products -> HTTP 500
--      {"error":"حدث خطأ غير متوقع"} on every variant tried
--      (plain, ?limit=100, ?visible=true; retried, still 500).
--      The live route (main branch, src/app/api/products/route.ts) queries
--      public.products with is_available = true AND is_visible = true for
--      public requests and returns fail(error) — the DB query itself fails
--      on the live deployment, so no product JSON is ever returned.
--   2. Public pages are client-side shells with no product data in the HTML:
--      /products (200), / (200, renders "0 منتج" + "جارٍ تحميل المنتجات"),
--      /iphone/18-pro (200), /iphone/18-pro-max (200), /compare (200).
--      No prices, no storage options, no variant data in any static HTML.
--      The model pages only prove two public model pages exist, each with a
--      4-colour selector (أسود/فضي/جليدي/برغندي) — that is not product rows.
--   3. /sitemap.xml lists only 5 URLs (/, /products, /services, /compare,
--      /support) — no product detail URLs exist publicly.
--   4. The homepage renders "0 منتج" (0 products).
-- Conclusion: the public catalog currently exposes no product records.
-- No price and no product was invented for this file (AGENTS.md: prices come
-- from the owner only; no fake data).
--
-- Mapping rules for the re-run (new schema, neon/0001_init.sql):
--   - categories: derive from the public catalog's category field; slug UNIQUE;
--     insert categories first, products reference category_id by slug lookup.
--   - products: name, slug (UNIQUE), description, model, condition
--     ('new' | 'like_new'), price (NULL when the public listing shows no
--     price, with price_on_inquiry = TRUE — and flag those rows in the report),
--     storage, color, color_hex, image_url (keep the
--     /images/iphone-official/... paths already in the repo;
--     157 files present in public/images/iphone-official/),
--     in_stock, stock_quantity, is_visible, is_featured, warranty_days.
--   - Idempotency: every INSERT uses ON CONFLICT DO NOTHING on the slug
--     unique constraint, so re-running the file is safe.
--   - Never invent a price or a product: only rows present in the public
--     catalog, with the exact public values.
--
-- Template for the re-run (commented out). The placeholders below are
-- UNQUOTED tokens on purpose: the template is documentation only and is
-- syntactically invalid if uncommented as-is, so it can never seed bad data.
-- Replace every __PLACEHOLDER__ with the real public value when re-running.
/*
INSERT INTO public.categories (name, name_ar, slug, display_order, is_active)
VALUES (__CATEGORY_NAME__, __CATEGORY_NAME_AR__, __CATEGORY_SLUG__, 0, TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  category_id, name, slug, description, model, condition, price,
  price_on_inquiry, storage, color, color_hex, image_url,
  in_stock, stock_quantity, is_visible, is_featured, warranty_days
) VALUES (
  (SELECT id FROM public.categories WHERE slug = __CATEGORY_SLUG__),
  __PRODUCT_NAME__, __PRODUCT_SLUG__, __PRODUCT_DESCRIPTION__,
  __PRODUCT_MODEL__, __CONDITION_new_or_like_new__, __PRICE_OR_NULL__, __PRICE_ON_INQUIRY__,
  __STORAGE__, __COLOR__, __COLOR_HEX__, __IMAGE_URL__/images/iphone-official/__FILE__,
  __IN_STOCK__, __STOCK_QUANTITY__, __IS_VISIBLE__, __IS_FEATURED__, __WARRANTY_DAYS_OR_NULL__
)
ON CONFLICT (slug) DO NOTHING;
*/
--
-- End of file: 0 category rows, 0 product rows.
