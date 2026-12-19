# Boox Store — Deterministic Support Engine Test Checklist

## Automated regression suite

Run:

\`\`\`bash
npm ci
npm run test:support
npx tsc --noEmit
npm run build
\`\`\`

The regression suite compiles and tests the no-provider parser / matching modules. It currently covers:
- Western, Arabic-Indic, and Extended Arabic-Indic digit normalization.
- Arabic diacritics, letter forms, and elongated chat spelling.
- Arabic clitics / suffixes and whole-token matching.
- English word boundaries (for example, "hi" must not match inside "this").
- Language fallback for numeric-only follow-up messages.
- Egyptian phone extraction with country code and separators.
- BX references with Arabic-Indic digits.
- English iPhone model names and Egyptian shorthand such as "١٨ برو ماكس".
- GB/TB and Arabic storage expressions.
- Boox finish aliases including Burgundy and Glacier.
- Egyptian and English price, discount, repair, delivery, greeting, and human-request intent matching.

CI runs the automated suite on every push to \`boox-store-2\` and every relevant pull request.

## Database and security checks

- [ ] Confirm the Vercel production deployment points to the expected Neon project and the required environment variables are present.
- [ ] Confirm the selected Neon database has the five support tables: \`support_conversations\`, \`support_messages\`, \`support_knowledge\`, \`support_handoffs\`, \`support_proposals\`.
- [ ] Verify that a customer cannot continue a conversation with only its UUID; a valid matching phone is required.
- [ ] Verify wrong phone / wrong BX reference cannot expose another customer's order.
- [ ] Verify admin APIs return 401 without an admin session and 403 for an authenticated non-admin.
- [ ] Verify admin takeover stops automatic replies and admin replies appear in the customer's existing thread.

## Live conversation tests

Use only real approved product/order data. Any invented number is a failure.

### Language and intent
- [ ] "بكام الايفون ١٨ برو ماكس ٢٥٦؟" → match model/storage and answer from stored data.
- [ ] "how much is iphone 18 pro max 256gb" → same stored configuration, English reply.
- [ ] "١٨ برو ماكس بكام" → recognize shorthand model.
- [ ] "بكاااام" → normalize elongated chat spelling.
- [ ] "واللون الأسود؟" after a model inquiry → reuse the earlier model context.
- [ ] "256" after an English-language conversation → retain English.
- [ ] "كام آخره؟" / "فيه خصم؟" → admin handoff, never invent a discount.
- [ ] Unknown wording → ask one clarification; a second unknown turn → handoff and proposal.

### Price and availability
- [ ] A new device with a real visible stored price may be quoted.
- [ ] A \`price_hidden = true\` product is never quoted.
- [ ] A \`price_on_inquiry = true\` product is never quoted.
- [ ] A used / like-new device is never quoted by the automatic brain, even when a numeric value exists internally.
- [ ] A model not sold by the shop is never given an invented price.
- [ ] In-stock and unavailable variants reflect current database state, not a stale answer.

### Customer context and admin handoff
- [ ] Order status requires the stored customer phone plus BX reference.
- [ ] Repair asks for missing model / issue details, then hands off for inspection.
- [ ] Trade-in and installments hand off.
- [ ] Human request hands off immediately.
- [ ] Admin reply is appended to the same conversation and becomes visible in the customer UI.
- [ ] Admin-approved knowledge phrase works on the next matching message; rejected proposals do not become knowledge.

## Known limitations

- This is a deterministic rule engine, not unrestricted human-level comprehension. It covers tested phrase patterns and admin-approved additions; it will not reliably interpret every novel sentence.
- Mixed Arabic/English messages answer in Arabic when Arabic letters are present, otherwise in English.
- A human team member must handle money, negotiation, discounts, commitments, unclear requests, repair valuation, and trade-in valuation.
- No live production conversation is marked verified until the active Vercel deployment, matching Neon project, actual product/order data, and admin session have been tested together.
