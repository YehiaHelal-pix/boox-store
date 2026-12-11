# Brief: product-display identity restyle (Boox Store rebuild)

## Context
Owner decision Dec 10, 2026 ~12:01 EET: the product display pages take the
VISUAL IDENTITY of the reference screenshot at
`~/workspace/user/files/239600_0_9731.png` — identity ONLY, not a specific
model, not the price. Read that image if your tools allow it; the identity is
also described in words below, so the work does not depend on image reading.

## Identity to apply (visual only)
- Dark premium near-black background (existing midnight `#050507`).
- Ambient purple/blue glow behind the product photo stage (STATIC background
  glow — never animated, never pulsing).
- Purple → blue gradient on the MAIN CTA only
  (e.g. `linear-gradient(135deg, #7C3AED, #2563EB)`), white text.
- Glassy chips/cards: translucent surface, soft 1px light border, radius
  20px, subtle backdrop blur where the existing glass rules allow it.
- Thumbnail gallery strip under the main photo (model page).
- Color selector dots for the four real colors.
- Clean Arabic premium typography — keep DESIGN.md fonts (Alexandria
  800/900 headlines, IBM Plex Sans Arabic body), radii (20px cards,
  14px controls), spacing.

## Scope — these files ONLY
- `src/app/globals.css` — add shared identity tokens + classes. Prefer
  additive classes; restyle only the product-display classes
  (`.model-photo`, `.detail-photo`, `.photo-views`, `.color-options`,
  `.color-swatch`, `.detail-layout`, `.model-layout`, price area).
  Define tokens as CSS variables under `:root` and give them a light-theme
  override under `[data-theme="light"]` (softer glow, same layout).
- `src/app/iphone/[model]/page.tsx` — restyle structure, same behavior:
  hero photo stage with ambient glow; photo views become a thumbnail
  gallery strip (views `finish` / `angle2` / `angle3` / `box` — use a view
  ONLY when that file exists on disk for the selected model+color);
  color dots for the four real colors; the «عرض الأجهزة» link becomes the
  gradient main CTA.
- `src/app/products/[id]/page.tsx` — same identity: photo stage with
  ambient glow; glassy info chips for values already in the row
  (condition / storage / color); primary CTA gradient (see below).
  The detail row has ONE image (`image_url`) — do NOT fabricate extra
  images; no multi-thumb strip here.
- `src/components/product-actions.tsx` — change button CLASSES only:
  the primary action (checkout link «اطلب الآن») uses the gradient CTA
  class; quote / waitlist buttons keep their current classes. Do NOT
  change any handler, URL, payload, or logic.

## Hard locked rules — breaking any of these fails the task
- Real photos ONLY from `public/images/iphone-official/`. Never generate,
  hotlink, or invent images. Model-page photos follow the existing URL
  pattern `iphone-18-pro[-max]-{color}-{view}.png|jpg`.
- Real colors ONLY: Black / Silver / Glacier / Burgundy. The purple phone
  in the screenshot is NOT a real color — never render it as a product
  color, swatch, or photo.
- NO invented prices. The price area renders the real DB price (existing
  red `.price` class) when present. When there is no price (null or
  hidden), render NOTHING in the price slot: remove the «السعر يحدده
  المتجر.» fallback paragraph on the detail page and the «السعر والتوفر
  يحددهما المتجر.» line on the model page. Do not replace them with other
  copy. Never copy the screenshot's EGP 84,999 / 89,999.
- NO invented specs. Chips show ONLY values already in the code/data
  (condition, storage, color, model name, color name). NO chip / camera /
  battery / display numbers (no 48MP, no A20, no 33h, no 6.9", no "New"
  badge, no taglines such as "Beyond Imagination"). Visual identity only.
- Zero emoji anywhere. No red buttons (red is for price text only).
  The gradient CTA is purple → blue, never red.
- Keep ALL existing behavior: color picker (real photos per color), photo
  views, language toggle, waitlist flow, quote flow, checkout link,
  tax lines, condition/storage/color display, unavailable = faded photo
  only (`.is-unavailable`, opacity .38) with NO written text — never
  write «غير متاح» anywhere.
- Do NOT build a 3D viewer. Gallery stays real photos only.
- Do NOT add a share button, comments, cases tab, or storage selector —
  none of these exist in this rebuild; do not invent them.
- Do NOT touch `admin/`, any API route, any migration, auth, checkout /
  payment logic, or any other page (homepage, catalog, checkout,
  services, support, account, auth). UI only, product-display pages only.
- The DESIGN.md "no neon glow" rule is OVERRIDDEN for these
  product-display pages only by explicit owner instruction (Dec 10,
  2026). The ambient glow is wanted here. Motion rules still apply:
  transform / opacity only, max 2 simultaneous, respect
  `prefers-reduced-motion`, no loops, no animated glow.

## Verification
- Run `npx tsc --noEmit` from the repo root and report the result.
  Do NOT run `npm run build` (the sandbox cannot run Turbopack builds;
  the parent verifies the build).
- Do NOT commit, push, merge, or deploy anything.
