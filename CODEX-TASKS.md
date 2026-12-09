# Codex Task Queue — Boox Store (branch: boox-store-2)

How to use: run ONE task at a time, on ONE account. When an account's free
usage runs out, switch to the other account and continue with the NEXT task
(cloud tasks do not transfer between accounts). Every task ends in a pull
request to `boox-store-2` — never merge without the owner's approval.
Rules live in `AGENTS.md` (repo root, branch boox-store-2). CI must pass
(`npm ci`, `npx tsc --noEmit`, `npm run build`).

## Experience principle (locked)
Everything dynamic and easy for the customer, never complicated: live updates
where it matters (replies, availability, request status), few steps, one
clear action per screen, plain language, no dead ends.

## Social icons (locked)
Squircle shape like the iPad dark-mode icon (dark glass #121216, ~28%
radius) with a soft smoky neon glow in the brand color, diffused — same shape
and size for every social icon. This replaces the earlier "no neon" note for
social icons only.

## Availability display (locked, updated 2026-11-27)
An unavailable product shows NOTHING written on it — only its photo is
faded/dimmed vs the other photos. This supersedes the earlier rule (greyed +
slash + "غير متاح حالياً" + WhatsApp CTA on the card). Tapping the faded
product still opens the «نبّهني لما يتوفر» waitlist flow.

## Task 1 — Land the iPhone photos on boox-store-2 (do this first)
PR #12 (branch `add/iphone-official-photos`) adds 46 iPhone photos under
`public/images/iphone-official/`. Open a PR from `add/iphone-official-photos`
into `boox-store-2` and make sure CI passes. Do NOT target `main`.

## Tasks 2+ — Redesign implementation (START ONLY after Claude finishes COMPLETELY with all details AND the owner approves the frontend — no partial approval)
The design lives in Claude's preview (7 boards): homepage, model pages,
payment page, service-request page («طلباتك»), admin as a separate site,
dark/light themes, Arabic/English with the «ع»/«E» switcher.
Implement in this order, one task each, one PR each:
1. Homepage (hero + device grid + services strip).
2. Model page (one page per model, color picker, 3D coverflow carousel).
3. Payment page (manual Vodafone Cash + InstaPay, reference + screenshot proof).
4. Service-request page («طلباتك»: form → WhatsApp + owner dashboard).
5. Dark/light theme + Arabic/English (RTL/LTR, «ع»/«E» icon).
6. Remove the public admin link from the store UI and delete the in-store
   `/admin` routes (the admin dashboard is a SEPARATE password-protected
   site, built separately — do not rebuild it inside the store).
7. «نبّهني لما يتوفر» waitlist: on an unavailable variant the customer leaves
   name + phone; the request (model + color + storage + phone + time) raises a
   notification in the admin dashboard; the admin replies from the dashboard;
   the reply appears live on the customer's screen in the site (in-site
   notification — no customer accounts; identity by phone + request number).
8. «لاقي جهازك» quiz: 3 questions (budget, use, new/used) → 2–3 recommended
   models; the customer can send the recommendation as an inquiry, which goes
   to the admin dashboard with the answers + phone, and the admin's reply
   appears live on the customer's screen (same notification loop as task 7).
9. Admin visibility controls: from the admin dashboard the owner toggles the
   visibility of EVERYTHING per product — price, discount, offer, and any
   other field. A hidden price is quoted via the admin-reply loop, never shown.
10. Open categories + product editing: the admin can list any product type
    (laptops, iPads, Apple displays, AirPods, cases, ...) and edit each
    product's photos and description from the dashboard.
11. Product comments: customers can comment on products; for each comment the
    customer chooses — like Facebook — to post it anonymously or with their
    real identity. The admin dashboard knows the real identity of every
    commenter even when anonymous to customers; the admin can delete any
    comment and move its position up or down among the comments.
12. Model cases tab: on each iPhone model page, a «جرابات الهاتف» (phone
    cases) tab opens the cases page for that model (cases linked to their
    model in the admin dashboard).
13. Tax fields: admin dashboard + product page show, per product: has tax
    (yes/no), tax value displayed (yes/no), tax-exempt (yes/no). Egyptian tax
    system — the admin enters the value; never invent rates or rules.
14. Share button on the product page: opens share options (WhatsApp,
    Facebook, copy link) — same icon identity as the social icons.
15. Dynamic Island search: a black pill in the top bar that expands on hover
    or tap (smooth spring) into a full search bar with live suggestions, then
    collapses back; floats on top on mobile; when idle it shows a live
    activity (e.g. how many devices arrived today).
16. Search filter, best possible form: horizontal scrollable filter chips
    under search (model, condition, storage, price) — one tap; active filters
    as removable pills; price as a slider with a live result count ("12
    devices") updating instantly; on mobile a bottom-sheet filter panel with
    big touch targets plus Apply / Clear all; sort as a segmented control
    (newest, price low to high, price high to low). Light filter animation:
    matching cards fade/scale in staggered, non-matching fade out, cards glide
    to their new positions (FLIP), result count pops — transform/opacity only,
    disabled under prefers-reduced-motion.

## Blocked / needs the owner
- PRICING RULE (CHANGED 2026-11-28, dual pricing): NEW devices with a fixed
  price SHOW the price upfront. USED devices = «اطلب عرض سعر»: the customer
  fills in their data first (product + name + phone); the admin replies with
  the price + details from the dashboard; the reply appears on the customer's
  screen (see tasks 7–8). Trade-in = evaluation after physical inspection.
  Maintenance = service chosen first, then cost shown. Installments = full
  details (financier, down payment, duration, total, installments, fees).
  Never invent a price; never copy a price from the web — real prices from
  the owner only.
- Real prices, shop address/hours, repair price list, warranty terms —
  never invent them; leave those sections out until the owner supplies them.
- No fake ratings or reviews.
