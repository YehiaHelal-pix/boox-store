# Boox Store rebuild — support-chat client (Codex brief)

Build the store support-chat client — the last missing store piece. Work directory:
`~/workspace/boox-store-work`, branch `rebuild/from-scratch` (already checked out).
Do NOT switch branches, do NOT commit, do NOT push, do NOT merge, do NOT deploy,
do NOT touch `main` / `boox-store-2` / the old Neon project / the live site, do NOT
apply migrations to any DB.

CONCURRENCY WARNING: a sibling fix round (review findings F-1..F-8) is running on
this same tree right now. Its files are `admin/**`, `src/lib/db.ts`,
`next.config.ts`, `.env.example`. Do NOT touch those files, do NOT revert their
changes, and do NOT commit anything. Your files are new files plus
`src/app/layout.tsx`, `src/lib/queries.ts`, `src/types/database.ts` — the fix
round does not touch those. If `git status` shows modifications you did not
make, leave them alone.

## Read first (before coding)

- `AGENTS.md`, `DESIGN.md`, `REBUILD-PLAN.md` in this directory — locked rules.
- `neon/0002_chat_system.sql` — the chat schema (already applied in the new
  migrations; do NOT change it).
- `admin/src/app/api/admin/support/conversations/route.ts`,
  `.../conversations/[id]/route.ts`, `.../[id]/reply/route.ts`,
  `.../[id]/takeover/route.ts`, `.../[id]/close/route.ts` — READ ONLY, the API
  contract your client must match. Do NOT edit anything under `admin/`.
- `src/lib/auth/server.ts`, `src/lib/auth/client.ts` — customer session.
- `src/lib/queries.ts` — reuse `normalizeEgyptianPhone` (line 25),
  `getPaymentTracking` (line 101), `canSubmitPaymentProof` (line 32). Do NOT
  write a second phone normalizer or a second order lookup.
- `src/lib/rate-limit.ts` — reuse `enforceRateLimit` + `requestIp` (DB-backed,
  fail-closed to 429). Follow the track route's usage pattern.
- `src/app/api/orders/track/[orderNumber]/route.ts` — the established pattern
  for phone-matched customer lookups: POST, phone in the JSON body (NEVER in
  the URL), Arabic 400/404/429/500 errors.
- `src/app/layout.tsx` — mount the floating widget here so it appears on all
  store pages. `src/app/api/` currently has NO chat routes — you build them.

## Verified facts (do not re-derive; verify by reading)

- Chat schema: `support_conversations` (id, customer_phone, customer_name,
  order_id nullable, status `active`|`handed_off`|`closed`, language `ar`|`en`);
  `support_messages` (conversation_id, role `customer`|`system`|`admin`, body
  1–4000 chars, source `rule`|`admin`|`customer`, source_ref);
  `support_knowledge` (intent, trigger_phrases, answer_template, is_active);
  `support_handoffs` (conversation_id, reason, admin_id, resolved_at);
  `support_proposals`. Seed answers in 0002 are generic and contain no prices,
  stock assertions, dates, or guarantees — keep that discipline.
- Admin reply inserts role `admin`, source `admin`, source_ref = admin user id,
  and returns 201; it 409s on a closed conversation. Takeover sets status
  `handed_off` + inserts a `support_handoffs` row with reason `admin_takeover`.
  Close sets status `closed`.
- `site_settings` is a key/value table (`key` TEXT PK, `value` JSONB) —
  `neon/0001_init.sql` ~line 166. Shop hours/contact come from it when a row
  exists.
- Locked facts (from AGENTS.md, not invented): payments are manual transfer
  only — Vodafone Cash + InstaPay to `01113614021`; customer sends transaction
  reference + receipt screenshot; order status stays "بانتظار تأكيد الدفع من
  المتجر" and is never "paid" before the owner confirms. Pickup hours are 24
  hours like the shop. Prices come from the owner only — never invent a price.
- Customer auth is phone-only: name + phone + 4-digit password via Neon
  Managed Better Auth (`getAuthSession()` in `src/lib/auth/server.ts`). Check
  what the session carries; if it carries the customer's phone, reuse it for
  the chat identity. If not, ask for name + phone at chat start and tie the
  conversation to that phone.

## Build

### 1. Customer chat client (store)

- A floating chat widget (button + panel) mounted in the root layout, on all
  store pages, AND a dedicated `/support` page — both share the same client
  logic (one `SupportChat` component + one hook, no duplicated logic).
- Identity: reuse the signed-in customer session when available; otherwise a
  short start form (name + phone) at chat start. The conversation is tied to
  the normalized phone; resume the customer's active conversation when one
  exists (store the conversation id in localStorage so a returning customer
  resumes it).
- Poll for admin replies every ~5s (no WebSocket) while the chat is open.
- Show states plainly in Arabic: waiting for an admin, admin replied, handed
  off to a human, closed.
- Arabic-first UI, DESIGN.md tokens (midnight `#050507`, titanium `#F5F5F7`,
  apple red `#FF3B30` for price only — NO red buttons; Alexandria 800/900
  headlines, IBM Plex Sans Arabic body; radii 20px cards / 14px controls;
  transform/opacity motion only), zero emoji, typed everywhere, no invented
  data.

### 2. Rule-based support brain (server-side, NO external AI provider — locked)

- Answers from the store's own rules + live admin data only. The brain speaks
  as Boox Store Customer Service. Intents, in order:
  1. Order status: a `BX-####` in the message → look it up with
     `getPaymentTracking(orderNumber, conversation phone)` and report ONLY what
     it returns (payment status + rejection reason if any). If no order matches
     that phone, say plainly the order was not found for that phone — never
     reveal another customer's order.
  2. `support_knowledge` intents (active rows only, trigger-phrase match).
  3. Greetings; shop hours (read `site_settings` first; locked fallback is
     24-hour pickup); payment instructions (Vodafone Cash + InstaPay to
     `01113614021`, transaction reference + receipt screenshot, status stays
     "بانتظار تأكيد الدفع من المتجر"); product availability — query the live
     products table and state ONLY what it says (visible + in stock, or that
     the admin will confirm); never invent a price — if no price is shown, say
     the admin will quote.
  4. Anything it cannot answer → hand off to a human admin WITH the
     conversation history: insert a `support_handoffs` row (reason e.g.
     `no_answer`), set the conversation status to `handed_off`, and tell the
     customer plainly a human from the store will follow up.
- Brain replies are inserted as role `system`, source `rule`. Run the brain
  synchronously when a customer message arrives so the reply comes back with
  the send response.
- Never invent prices, hours, or order data. Never call any external AI
  provider.

### 3. Customer chat API routes (store app — build them; none exist yet)

- `POST /api/chat/conversations` — start (or resume) a conversation:
  body `{name?, phone}` → normalize the phone, return the customer's existing
  active conversation or create one. Rate-limited per IP + phone.
- `POST /api/chat/conversations/[id]/messages` — send: body `{phone, body}`
  (1–4000 chars). Verify `conversation.customer_phone === normalized phone`
  first — a customer can only read/write their own conversation, never
  another customer's (403/404 otherwise; do not leak which). Insert the
  customer message (role `customer`, source `customer`), run the brain, return
  the brain reply + conversation status. 409 if the conversation is closed.
- `POST /api/chat/conversations/[id]/poll` — fetch: body `{phone, after?}` →
  messages since `after` (or the latest page) + conversation status. Same
  phone check. Rate-limited.
- All three rate-limited with the existing DB-backed `enforceRateLimit`
  (sane limits, e.g. start 10/hour/IP+phone, send 30/min/IP+phone, poll
  60/min/IP). Malformed JSON → 400, never 500. Thin routes: data access in
  `src/lib/queries.ts`, types in `src/types/database.ts` (add
  SupportConversation / SupportMessage / SupportHandoff types).
- Do NOT touch the admin app except reading it as a contract reference.

## Do NOT

- Do NOT implement OTP. Do NOT touch `admin/`, `src/lib/db.ts`,
  `next.config.ts`, `.env.example`. Do NOT apply migrations. Do NOT add admin
  routes/pages/links to the store. Do NOT invent data.

## Verify + report

- Run `npx tsc --noEmit` ONLY in the store app (do NOT run `npm run build`
  in the sandbox — it fails there, the parent verifies the build). If tsc
  fails because the sibling fix round is running tsc at the same moment,
  wait briefly and re-run it once.
- Report the exact files changed/added and the tsc result. Leave all changes
  UNCOMMITTED.
