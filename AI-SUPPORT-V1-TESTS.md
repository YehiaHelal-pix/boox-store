# AI Support System — v1 Test Checklist

Built 2026-11-29, branch `boox-store-2`, working tree (not committed).

## What is verified already (2026-11-29, this build)

- [x] `npx tsc --noEmit` — **exit 0** (run twice; two real errors found and
  fixed during the build: a missing exhaustive return, then a narrowing gap).
- [x] `npm run build` — **exit 0**; all 14 new routes in the output
  (`/support`, `/api/support/chat`, `/api/support/chat/[id]`, 11 admin
  support routes); Proxy registered.
- [x] `grep` over all new code — **zero `any`, zero `as` casts**
  (only the English word in comments and `as const`).
- [x] Migration 0001 + 0002 executed on a **local scratch Postgres 16**
  (NOT live Neon): both exit 0; 0002 re-run exit 0 (idempotent, 0 seed
  rows the second time). 5 support tables, 14 indexes, 3 triggers,
  5 seed knowledge rows. Hot-path queries run with test data: model
  lookup (18, pro_max, 256GB) returned exactly the 2 matching rows;
  orders-by-phone returned the seeded order; proposal upsert collapsed
  to 1 row with occurrences = 2; approve transaction committed;
  `updated_at` trigger bumps on update. Trigram index proven usable
  (Bitmap Index Scan with `enable_seqscan = off`); at 4,903 rows the
  planner still prefers a seq scan, which is correct — the index pays
  off as the catalog grows. Scratch DB dropped afterwards; local
  cluster stopped.
- [ ] The live conversation tests below are **NOT RUN YET** — they need
  migration 0002 run on live Neon + env vars + real products/orders.

## Preconditions (run first)

1. Run `neon/0002_chat_system.sql` in the Neon SQL Editor (same way as
   0001). Verify: 5 tables exist (`support_conversations`,
   `support_messages`, `support_knowledge`, `support_handoffs`,
   `support_proposals`), seed knowledge = 5 rows.
2. `DATABASE_URL` + `NEON_AUTH_BASE_URL` + `NEON_AUTH_COOKIE_SECRET` set
   (deploy preview or local `.env.local` — never committed).
3. Seed at least: one visible new iPhone 18 Pro Max 256GB with a real
   price, one used device with `price_on_inquiry = true`, one visible
   product with `stock_quantity = 0`, one order with a known phone.

## Static verification (run in the repo)

- [x] `npx tsc --noEmit` — exit 0, no errors.
- [x] `npm run build` — exit 0, Proxy registered, `/support` in the output.
- [x] `grep -rn "any" src/lib/support/ src/app/api/support/ src/app/api/admin/support/ src/components/support/` — no `any` type (only the word in comments).

## Conversation tests (live, via /support in the browser)

For each: the answer must match the DB exactly — same price, same stock,
same order status. Any invented number = FAIL.

### Intent + language
- [ ] "بكام الايفون ١٨ برو ماكس ٢٥٦؟" (Arabic-Indic digits) → real price from the DB.
- [ ] "how much is iphone 18 pro max 256gb" → same price, English reply.
- [ ] "بكام الايفون 18 برو ماكس" then "واللون الاسود؟" → follow-up keeps the model (context).
- [ ] "كم سعره" (Gulf) / "بقديش" (Levantine, if covered) → price intent, no handoff.
- [ ] "السلام عليكم" → greeting, no handoff.

### Price guardrails
- [ ] Used device with `price_on_inquiry = true` → NO price quoted; handoff created; admin inbox shows it as `handed_off`.
- [ ] Model the shop does not sell ("ايفون 19 برو ماكس") → NO price invented; handoff `product_not_found`.
- [ ] Change the product price in the admin, ask again → the NEW price is quoted (live data, no frozen copy).

### Availability
- [ ] In-stock variant → "متاح" with the real quantity.
- [ ] `stock_quantity = 0` variant → "غير متاح حالياً", no quantity invented.

### Order status
- [ ] "حالة طلبي" + phone of the seeded order → correct status + product + total.
- [ ] Same, with a wrong phone → "مفيش طلبات مسجلة", and NO order of another customer is shown.
- [ ] "حالة طلبي" with no phone → the system asks for the phone (no handoff).

### Handoff triggers
- [ ] "عايز اقسط" → handoff, reason `installments`; inbox shows it.
- [ ] "عايز اكلم حد" → handoff, reason `customer_requested_human`.
- [ ] Gibberish / unknown phrasing → handoff `unknown_intent` + a row appears in `support_proposals` (occurrences = 1); sending it twice → occurrences = 2, still one row.
- [ ] Repair "الشاشة مكسورة" with no model → asked for the model (no handoff yet); with model + issue → handoff `repair_request`.

### Admin side (needs an admin session)
- [ ] GET /api/admin/support/conversations → inbox lists the test conversations with message counts.
- [ ] POST reply on a handed-off conversation → message stored as role `admin`, conversation stays `handed_off`.
- [ ] POST takeover on an active conversation → status `handed_off`, one handoff row; second takeover → same handoff, no duplicate.
- [ ] POST close → status `closed`, open handoffs resolved; further customer POST → 409.
- [ ] Knowledge: create a row, ask its trigger → the new answer is used; edit it → the edited answer is used; delete it → the built-in answer returns.
- [ ] Proposal approve → knowledge row created + proposal `approved`; asking the phrase → the approved answer is used.
- [ ] Proposal reject → proposal `rejected`, no knowledge row created.
- [ ] GET /api/admin/support/modules → support `live`, installments/finance/inventory/purchases/sales `planned`.
- [ ] All admin endpoints without a session → 401; as a non-admin user → 403.

### Customer chat UI
- [ ] /support opens, phone form validates (bad phone → inline error), chat starts.
- [ ] Language toggle ع/E flips RTL/LTR and the reply language follows the message language.
- [ ] Refresh → the conversation restores from localStorage with history.
- [ ] After handoff, an admin reply appears within ~30s (polling).
- [ ] "Load older messages" appears on long conversations and prepends the older page.
- [ ] Zero emoji anywhere in the chat UI.

## Known limits (v1, by design — not bugs)
- Order lookup by phone + order number: order ids are UUIDs; a short
  8-hex-char prefix is matched, full UUIDs match exactly.
- iPhone SE has no generation number in its model name, so the signature
  matcher does not match it — the brain asks for clarification.
- The brain answers in the language of the latest message; mixed
  Arabic/English answers in Arabic.
- No live test has run yet: no query has hit the live Neon DB from this
  code, no auth flow has run against Neon Auth.
