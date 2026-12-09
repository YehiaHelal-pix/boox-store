# AI Customer-Service System — Boox Store

Ordered by the owner 2026-11-29 16:40 EET: build the AI system, **NOT a scripted bot**.
The fixed script is superseded — the admin's script becomes knowledge/rules that feed the system.

## What "not a bot" means (behavior)

- Understands the customer's words in any phrasing (intent), not keyword matching on a fixed script.
- Answers from the store's **real data** (Neon): product, price, stock per variant (model + color + storage), order status, policies from admin settings.
- Remembers the conversation (context): never asks twice, follows up on what was already said.
- Knows its limits: **never invents a price, a stock state, a promise, or a date.** When unsure, or when money / a commitment is involved, it hands the conversation to the admin (inbox) and tells the customer plainly.
- Feels human in smoothness; never claims to be a named human employee.

## Architecture (layers)

1. **Data layer (Neon, built)** — products, variants, stock, orders, settings, admin rules. `src/lib/db.ts` + `queries.ts`.
2. **Knowledge** — admin-defined rules + answers + prices (admin page). The source of truth. No answer may contradict it.
3. **Brain (in-house, no provider)** — one module, `answer(message, context)`, built and owned by the store:
   - **Smart engine:** intent matching + real data lookup + replies composed from the customer's actual data (price, stock, order). Already beyond a fixed script; needs no paid API.
   - **No external provider (owner, 2026-11-29 16:43 EET):** no OpenAI / Claude / Gemini API, no per-message cost, no dependency on any third party. The brain grows over time: more intents, wider phrasing coverage (Arabic + English), and learning from the admin's corrections — the domain is narrow (one shop: phones, prices, orders, repairs), so an in-house engine covers it.
4. **Conversation API** — `POST /api/support/chat` (create / continue a conversation), `GET /api/support/chat/[id]` (history). Conversations + messages stored in Neon.
5. **Admin side** — live inbox, take over any conversation, edit knowledge/rules, see what the system answered and correct it (corrections feed the knowledge).
6. **Guardrails (hard rules, in code)** — no price / stock / promise unless read from the DB or admin rules; money actions (confirm an order, change a price) only by the admin; every auto-answer logged with its source (`rule` / `llm` / `admin`).

## Language understanding & learning

- **Any dialect, Arabic + English:** understands Egyptian, Gulf, Levantine and other Arabic dialects, Modern Standard Arabic, and English — including mixed Arabic/English in one message. Dialect words map to the same intent (e.g. price / «بكام» / «كم سعره» / «how much»).
- **Numbers:** understands prices, quantities, order numbers, phone numbers, model and storage numbers — in Western digits (123) and Arabic-Indic digits (١٢٣), with or without separators.
- **Learns from the site:** the knowledge follows the live store data — when a price, product, or policy changes in the admin, the system answers from the new value at once (it reads the DB, never a frozen copy).
- **Learns from conversations:** every conversation is logged; frequent phrasings the system didn't understand are surfaced to the admin as proposed new triggers/answers, and the admin approves them — that is how the knowledge grows with the volume of customers. Learning is admin-approved: a customer can never teach the system a wrong price or promise.

## Intents (v1)

- Price inquiry — new device: real price; used device: admin-set price per device, else the «اطلب عرض سعر» request flow.
- Availability per variant (model + color + storage).
- Order status (by phone + order number).
- Repair / maintenance request, trade-in, installments, delivery, warranty, payment methods (Vodafone Cash + InstaPay to 01113614021).
- Greeting / thanks / "I want a human" → hand off to the admin.

## Build status — 2026-11-29 (v1 built, in the working tree, branch boox-store-2)

- Migration `neon/0002_chat_system.sql` reviewed (triggers idempotent, `language` on
  conversations, inbox composite index, `support_proposals` table for admin-approved
  learning, seed knowledge rows, trigram index on `products.model` + btree on
  `products.color` for the brain's hot paths). **File only — not run on live Neon yet.**
- Brain: `src/lib/support/` — `normalize.ts` (digits, Arabic forms, language),
  `intents.ts` (weighted triggers, Egyptian/Gulf/Levantine/MSA + English),
  `entities.ts` (phone, order ref, model signature, storage, color),
  `guardrails.ts` (numeric verification, money-intent handoff),
  `replies.ts` (bilingual copy), `brain.ts` (orchestrator, read-only),
  `queries.ts` (data layer), `validation.ts`, `admin-guard.ts`, `client.ts`.
- API: `POST /api/support/chat`, `GET /api/support/chat/[id]`;
  admin module `GET/POST /api/admin/support/conversations…` (inbox, reply, takeover,
  close), `/knowledge…`, `/proposals…` (approve/reject), `/modules` (registry).
- Admin modules registry: `src/lib/admin/modules.ts` — support is live; installments,
  finance (P&L), inventory, purchases, sales are registered as `planned` (architecture
  only, not built). The support module is ONE module of the admin control center.
- Customer chat UI: `/support` page + `src/components/support/SupportChat.tsx`
  (AR/EN, RTL/LTR, phone identity, 30s polling for admin replies).
- Verification: `npx tsc --noEmit` + `npm run build` — see AI-SUPPORT-V1-TESTS.md.
  Live-DB verification still needs migration 0002 run on Neon + env vars.

## Tables

Draft: `neon/0002_chat_system.sql` (file only — **NOT run on the live DB yet**; run after review).
- `support_conversations` — id, customer_phone, customer_name, order_id, status (`active` / `handed_off` / `closed`), language (`ar` / `en`), created_at, updated_at.
- `support_messages` — id, conversation_id FK, role (`customer` / `system` / `admin`), body, source (`rule` / `llm` / `admin` / `customer`), source_ref, created_at.
- `support_knowledge` — id, intent, trigger phrases, answer_template, is_active, updated_by, updated_at. Admin-editable.
- `support_handoffs` — id, conversation_id FK, reason, admin_id, resolved_at.
- `support_proposals` — id, phrase, normalized_phrase (unique), suggested_intent, suggested_answer, occurrences, status (`pending` / `approved` / `rejected`), conversation_id, resolved_at, resolved_by. Admin-approved learning only.

## Build order

1. Route rewrite finishes (running now) — the system reads the same data layer; no parallel builder in the same repo.
2. Migration 0002 (file now; run on Neon after review).
3. Data + knowledge layer, conversation API, guardrails.
4. Admin inbox + takeover + knowledge editor (design via Acct 3 Stage 3).
5. Customer chat UI (design via Acct 2 Stage 3 product page + homepage).
6. v1 verification: scripted conversation tests (every intent, wrong-price guard, handoff) + `tsc` + `build`.
7. Ongoing growth: expand intents + phrasing coverage from real conversations; every admin correction feeds the knowledge. No external provider, ever, unless the owner orders otherwise.

## Verification

- `npx tsc --noEmit` + `npm run build` after every step.
- Conversation tests: auto-answers match the DB exactly; no invented prices; handoff triggers correctly; admin takeover works.
