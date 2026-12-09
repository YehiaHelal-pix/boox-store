# Fix round — Boox Store rebuild Phase 2 review follow-ups

Work directory: `~/workspace/boox-store-work`. Branch `rebuild/from-scratch`
(already checked out — do NOT switch branches). Do NOT push, merge, deploy,
or touch any live database; do NOT apply migrations; leave all changes
UNCOMMITTED.

The independent review of Phase 2 was PASS WITH FOLLOW-UPS (0C/0H/1M/6L/7I).
Fix the MEDIUM + 3 LOWs below, one change at a time. Do NOT touch the other
findings (L-4 stock, L-5 dedup, L-6 limiter trust, M-3 RLS, INFO items) —
they ride with Phase 3 / pre-live work.

## M-1 (MEDIUM) — pre-check order ownership BEFORE the Blob upload

`src/app/api/orders/[orderNumber]/payment/route.ts` currently calls
`storePaymentReceipt(orderNumber, receipt)` before `submitPaymentProof`,
so anyone can persist up to 10 MB blobs against any `BX-####` (including
nonexistent orders) and every failed attempt leaves an orphaned blob.

1. Add a `canSubmitPaymentProof(orderNumber: string, phone: string)` function
   in `src/lib/queries.ts`: SELECT 1 from `public.orders` WHERE
   `order_number = $1 AND customer_phone = $2 AND payment_status IN
   ('not_submitted', 'rejected')`, normalizing the phone with the existing
   `normalizeEgyptianPhone` (return false when it returns null) and
   validating the `BX-\d{4}` order-number format first.
2. In the payment route, after validating the form fields (phone, reference,
   receipt file) and BEFORE calling `storePaymentReceipt`, call
   `canSubmitPaymentProof(orderNumber, phone)`; return 404
   (`{ error: 'تعذر ربط الإثبات بهذا الطلب.' }`) when it returns false.
3. Keep `submitPaymentProof`'s atomic UPDATE (with `AND customer_phone = $4`)
   as the final guard — its WHERE clause makes a double-submit race safe.

## L-1 (LOW) — phone in the tracking URL query string

`src/app/orders/track/page.tsx:7` fetches
`/api/orders/track/${order}?phone=${phone}`, so the phone (the sole
authenticator) lands in logs and browser history.

1. Change the track API route (`src/app/api/orders/track/[orderNumber]/route.ts`)
   from GET to POST: read `{ phone }` from the JSON body instead of the query
   string. Keep the rate limit (20/min/IP), the 400 when the phone is missing,
   the 404 when not found, and the same response shape. The phone must still
   be normalized before comparing (already done inside `getPaymentTracking`).
2. Update the track page fetch to POST with
   `headers: { 'Content-Type': 'application/json' }` and
   `body: JSON.stringify({ phone })`. Keep the same UI and result labels.

## L-2 (LOW) — no rate limit on GET /api/products

`src/app/api/products/route.ts` is the only unthrottled route. Add
`enforceRateLimit` (60/min/IP) using the existing `enforceRateLimit` /
`requestIp` from `@/lib/rate-limit`, in the same style as the other routes
(key prefix `products:`, 429 response with a short Arabic error message).

## L-3 (LOW) — CSP allows 'unsafe-eval'

In `next.config.ts`, drop `'unsafe-eval'` from the `script-src` directive.
Keep `'unsafe-inline'` (Next.js needs it unless nonces are adopted). Do not
change any other header.

## Rules

- No admin routes/pages inside the store app; no emoji; no red buttons
  (red for price only); no invented prices, ratings, reviews, or claims;
  AR/EN; dark/light themes.
- Verify with `npx tsc --noEmit` ONLY. Do NOT run `npm run build` (it fails
  in this sandbox; the parent verifies the build).
- Report the exact files changed and the tsc result.
