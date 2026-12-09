# Fix 3 Phase 2 defects — Boox Store from-scratch rebuild (branch rebuild/from-scratch)

Work directory: ~/workspace/boox-store-work. Branch `rebuild/from-scratch` is already checked out. Do NOT switch branches. Do NOT push, merge, deploy, or touch any live database; do NOT apply migrations; leave all changes UNCOMMITTED. Verify with `npx tsc --noEmit` ONLY — do NOT run `npm run build` in the sandbox (it fails there; the parent verifies the build). One change at a time.

Read DESIGN.md first for the motion rules (line 109) and the locked rules before touching the catalog.

## Fix 1 — BUILD FAILURE, root cause (do not patch the symptom)

`npm run build` fails prerendering `/services`:
`TypeError: c.scenes.map is not a function` at `src/app/services/page.tsx:5:49`.

ROOT CAUSE (verified by the parent): the `scenes` data array lives in `src/components/service-scenes.tsx`, which starts with `'use client'`, and is exported with `export { scenes };`. `src/app/services/page.tsx` is a Server Component importing `{ ServiceScenes, scenes }` from it. Across the React Server Components boundary, a plain data export from a client module does NOT arrive as the array — it arrives as an opaque client reference — so `scenes.map` is not a function at prerender.

FIX AT THE ROOT: move the `scenes` array out of the client module into a server-safe module, e.g. `src/lib/service-scenes-data.ts` (no `'use client'`), exporting the same 4 scenes with the same titles/subtitles/marks. `src/app/services/page.tsx` imports `scenes` from that module. `src/components/service-scenes.tsx` keeps ONLY the `ServiceScenes` GSAP wrapper (it never uses `scenes` itself) and must NOT export the data. The page must prerender cleanly. Do not change the scene content, the Activation Lock wording, or the GSAP behavior.

## Fix 2 — LOCKED-RULE WORDING: the phrase «غير متاح» / «غير متاحة» must never appear in user-facing copy

Grep `src/` for «غير متاح» and «غير متاحة» and eliminate EVERY user-facing occurrence (4 found):

1. `src/app/api/orders/route.ts:20` — 409 message 'هذا المنتج غير متاح للطلب الإلكتروني.' → reword so it offers the waitlist instead of stating unavailability (e.g. that the product is not offered for online ordering right now and the customer can join «نبّهني لما يتوفر»). KEEP the 409 status; change only the message.
2. `src/app/checkout/page.tsx:10` — the fallback `<p>المنتج غير متاح للطلب الإلكتروني.</p>` → replace with the waitlist offer. REUSE the existing `<ProductActions productId={...} available={false} purchasable={false} />` from `src/components/product-actions.tsx` (it already posts name+phone to `/api/products/[id]/waitlist` and its button is «نبّهني لما يتوفر»). Do not build a second waitlist form.
3. `src/app/orders/track/page.tsx:14` — fallback label 'حالة الطلب غير متاحة.' → reword to avoid the phrase (e.g. 'تعذر عرض حالة الطلب.').
4. `src/app/payment/[orderNumber]/page.tsx:15` — 'بيانات التحويل غير متاحة حاليًا. لم يضف المتجر بيانات الدفع بعد.' → reword to avoid the phrase (same meaning, no «غير متاحة»).

After the edits, grep again and confirm ZERO occurrences of «غير متاح» / «غير متاحة» remain in `src/`.

## Fix 3 — FLIP ANIMATION for the catalog (DESIGN.md:109)

DESIGN.md requires: "matching cards fade/scale in staggered, non-matching fade out, cards glide (FLIP), result count pops; transform/opacity only; disabled under prefers-reduced-motion".

Current state (`src/components/product-catalog.tsx`): the grid has `key={`${condition}-${term}-${ceiling}`}`, which RE-MOUNTS the whole grid on every filter change — that destroys element continuity, so no FLIP is possible. Only a `rise-in` keyframe runs.

Implement real FLIP: remove the remounting grid `key` (cards keep stable `key={product.id}`); before a filter/sort/term change, record each visible card's bounding rect by product id (First); after the filtered list renders, measure the new rects (Last); invert with `transform: translate(...)` (and scale if size changed); then play the transition back to identity with transform/opacity only. Matching cards fade/scale in staggered; non-matching fade out; result count pops. Everything disabled under `prefers-reduced-motion`. Do not change the filter behavior, the card markup, or the data flow — only the animation.

## Rules

No admin routes/pages inside the store app; no emoji; no red buttons (red for price only); no invented prices, ratings, reviews, or claims; AR/EN; dark/light themes. Report the exact files changed, the tsc result, and anything left incomplete.
