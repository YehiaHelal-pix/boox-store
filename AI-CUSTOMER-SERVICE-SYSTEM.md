# Boox Store — Deterministic Customer-Service Engine

## Non-negotiable operating mode

This system is **not generative AI**. It does not call an LLM, use machine learning, send customer messages to an AI provider, or depend on a third-party conversational service. It is an in-house deterministic engine built from typed rules, normalized text, weighted intent triggers, entity extraction, live Neon reads, admin-managed knowledge, and explicit state transitions.

The target is natural customer service, not impersonation. Arabic responses use Egyptian colloquial phrasing where appropriate; English messages receive English replies. The service must never claim to be a named human employee. It tells the customer when the store team needs to take over.

A deterministic matcher cannot reliably understand every sentence a person might invent. Its safe behavior is:
1. Match known requests and answer only from verified store data or active admin knowledge.
2. Ask one concise clarification when the intent is not clear.
3. If the next message remains outside known coverage, hand the thread to the admin and record the unmatched phrasing as a proposal.
4. Keep money, negotiation, and commitments under human control.

## Customer experience

- Customers enter the same support conversation from the site-wide Ask Boox button, an inline product question, or \`/support\`.
- A product-linked entry carries the product name into the initial question.
- A customer identifies the conversation with their phone number. Every continuation request must provide the same stored phone; a conversation UUID by itself is not authorization.
- The thread remembers recent customer messages, so a follow-up such as "واللون الأسود؟" can reuse the model from the earlier message.
- Customers can write Egyptian colloquial Arabic, supported MSA/dialect variants, English, or mixed Arabic/English.
- Numbers are normalized across Western digits, Arabic-Indic digits, and Extended Arabic-Indic digits. Common separators in phone numbers and storage references are accepted.
- A numeric-only follow-up (for example, \`256\`) keeps the selected/current conversation language.
- Once the admin takes over, the engine stops auto-answering. Further customer messages are saved and acknowledged; the admin owns the thread.

## Architecture

1. **Live data** — product variants, stock, public-price visibility, orders, store settings, and payment details are read from the existing Neon data layer. Data changes made by the admin are reflected on the next relevant question.
2. **Normalization** — \`src/lib/support/normalize.ts\` handles digit systems, Arabic letter variants, diacritics, chat elongation, token boundaries, and bounded word-form tolerance.
3. **Entity extraction** — \`entities.ts\` extracts Egyptian phone numbers, BX order references, iPhone model signatures, storage, and store-listed colours. Entity memory merges recent customer messages; the newest value wins.
4. **Intent matching** — \`intents.ts\` uses weighted built-in triggers and active admin knowledge phrases. Matching is phrase-based with word boundaries and bounded Arabic/English morphology tolerance; it is not unrestricted natural-language understanding.
5. **Brain / orchestrator** — \`brain.ts\` is read-only. It chooses an action, composes replies from known templates and live rows, and returns source metadata, handoff reasons, and unmatched-phrase proposals.
6. **API and persistence** — \`POST /api/support/chat\` stores customer and system messages, state changes, handoffs, and proposals. \`GET /api/support/chat/[id]\` returns history only after checking the stored phone.
7. **Admin operations** — the separate admin side uses protected APIs for inbox, detail, takeover, reply, close, knowledge editing, and proposal approval/rejection.
8. **Customer UI** — \`/support\` is the shared live thread. It polls the history endpoint while visible so admin replies become visible without a page refresh.

## Supported intent families

- Greeting and thanks.
- New-device price inquiry.
- Price negotiation / discount request: always handed to the admin.
- Availability by model, colour, and storage.
- Order status by the conversation phone and exact BX order reference.
- Repair intake: collect the model and issue, then hand off for inspection.
- Trade-in: collect device context, then hand off for physical valuation.
- Installments: always hand off because terms and approvals are store-controlled.
- Delivery, warranty, payment methods, shop hours.
- Human request: immediately hand off.
- Unknown request: clarify once; repeated unknown wording goes to the admin.

The current trigger library includes Egyptian expressions such as \`بكام\`, \`عامل كام\`, \`كام آخره\`, \`لسه موجود\`, \`الموبايل مش بيفتح\`, and \`عايز أكلم موظف\`, alongside supported English phrases. The admin can expand coverage by approving new trigger phrases and answer templates.

## Price and data guardrails

- Only **new** products with a positive stored price, \`price_on_inquiry = false\`, and \`price_hidden != true\` may be quoted automatically.
- Used / like-new devices are never quoted by the automatic brain.
- Admin-hidden prices are never quoted.
- The brain does not invent stock, quantity, order status, warranty, bank terms, delivery cost, dates, discounts, or promises.
- Every numeric reply is checked against the numbers used to compose it from the database/settings.
- Price negotiation, discount, installments, and trade-in valuation are routed to the store team.
- Order status lookup uses the phone stored on the conversation plus the supplied BX reference. A phone typed only into the chat message is not used to access another person's order.
- If a query fails or facts are incomplete, the system hands off rather than guessing.

## Admin-controlled learning

- Every conversation and message is persisted.
- Unmatched phrases are grouped by normalized wording and occurrence count.
- An admin reviews the phrase, chooses a supported intent, and writes the approved trigger/answer.
- Approval creates a knowledge row; rejection does not teach the system anything.
- A customer message can never alter prices, stock, policy, or the answer library by itself.

## Current verification boundary

- Deterministic parsing and intent regression tests live in \`scripts/test-support-engine.cjs\` and run with \`npm run test:support\`.
- CI runs \`npm ci\`, \`npm run test:support\`, \`npx tsc --noEmit\`, and \`npm run build\`.
- The chat schema is represented by \`neon/0002_chat_system.sql\`. Whether a specific production deployment uses the intended Neon project and environment variables still needs deployment-level verification; a successful code build alone does not prove that the live inbox or live customer conversation is connected.
- Live conversation tests require a known deployment, the matching Neon project, a valid admin session, and representative real product/order data. Never seed fabricated prices or orders into production for testing.
