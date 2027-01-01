# Admin inner pages — before/after mobile screenshots (390px)

The real admin pages are session-gated (`requireAdminPage` + admin APIs),
so they cannot be opened locally without owner credentials, and no
production data or secrets were used. These shots are a **local safe
simulation**: the same shell/page markup and class names as
`src/app/admin/**` + `src/components/admin/**`, the real compiled
Tailwind CSS (`admin/src/app/admin-globals.css` via PostCSS) and the
real `admin-studio.css`, rendered in headless Chromium at 390x1400
with local sample data only (no invented prices — products show
«اطلب عرض سعر»). `before-*` was captured before the redesign edits,
`after-*` after, with the identical harness.

Pages: overview, dashboard (orders tab), products, product-form,
categories, filters, homepage, leads, support, accounts.
