# Gentry – UI/UX design audit

Date: 2026-12-03
Scope: customer storefront (home, product page, header, shared CSS) and a quick read of checkout. Checked against the rules in `CLAUDE.md`. Based on reading the code in `frontend/src` (not a live browser test), so visual issues should be confirmed on a 390px phone.

Most important first. Each item says where it is and what to change. No code was changed.

## 1. Fix first (breaks your own rules)

| # | Problem | Where | Fix |
|---|---------|-------|-----|
| 1 | Buttons are about 42px tall. Rule: at least 52px. Size buttons (~40px), `.btn.sm` (~30px) and the search/sort bar (48px) are also short. | `globals.css` `.btn`, `.size`, `.btn.sm`, `.shopbar` | Set `min-height: 52px` on `.btn`, `.size`, inputs and selects. Remove or limit `.btn.sm` to admin. |
| 2 | Body text is the browser default 16px. Rule: 17px or larger. Much of the UI is smaller: nav 13px, labels/eyebrows/headers 11–12px, badges 10.5px, muted text 14px. | `body`, `label`, `.eyebrow`, `.badge`, `.muted`, `.trust span`, `.timeline .step` | `body { font-size: 17px }`. Raise `.muted` to 1rem. Keep tiny uppercase text only for decoration, never for information (stock, status, delivery). |
| 3 | Text sits over a product photo on the home hero (name and price pill). Rule: no captions or text over products. Badges ("Only 3 left", "New") are also over photos. | `app/page.tsx` `.hero-img .pill`, `.badge` | Remove the pill. Move badges below the image, next to the price. |
| 4 | Gradient and decorative effects remain. Rule: flat only, no decorative effects. | `.pdp-stage` radial gradient; `rise` fade-in animations; image zoom on hover (`.media`, `.hero-img`); `--shadow`/`--soft` variables | Make `.pdp-stage` flat `#f5f5f5`. Delete the animations and zoom. Delete the unused shadow variables. |
| 5 | Badges and some inline elements stay rounded. Rule: square corners. | `.badge` (999px, not in the reset list), cart thumbnail `borderRadius: 8` inline in `cart/page.tsx` | Add `.badge` to the reset list. Remove the inline radius. |
| 6 | Grid tile colour is `#efefef` in code but the colour list says `#f5f5f5`. CLAUDE.md contains both. | `.media, .pimg` | Pick one. Suggest `#f5f5f5` so cards and tiles match. Update CLAUDE.md to match. |
| 7 | Sold-out badge (`#777` on white, 10.5px) is too faint. | `.badge.out` | Use black text on white with a black border, at least 14px. |

## 2. Product page

- **Layout.** Three columns on desktop (info, photo, thumbnails + buy box), vertically centred. The eye has to jump left, centre, right. Better: photo on the left (large), one column on the right with name, price, size, then the button. Thumbnails under the photo.
- **Button wording.** "Get it" and "Your look" are unclear. Use "Add to bag". The "Your look" panel repeats the name and price already shown. Remove it and keep one button.
- **One main action.** Price appears three times (title on mobile, buy box, grid). Show it once above the sizes.
- **Disabled state.** The button says "Pick size" but nothing points to the sizes. When no size is picked, show "Choose a size" in black text above the sizes after a tap on the disabled button, or keep the button enabled and show the message.
- **Added to bag.** The only feedback is the button changing to "View bag →". Add a plain line: "Added to your bag." and keep "Continue shopping" reachable.
- **Sold-out sizes.** Struck-through and faded at 40% opacity, with no explanation. Add "Sold out" text for screen readers (`aria-label`) and keep the strike.
- **Mobile buy bar.** Fixed bar at the bottom is good. It hides the name and price (`.look > div:first-child { display:none }`), so after scrolling the customer cannot see which size is picked. Show size and price in the bar.
- **Thumbnails.** Counter "1 / 4" and "View" header add noise. Remove the numbered section heads ("01 Size", "02 View"). One idea per section.
- **Photo order.** Code puts the product-only photo last. This matches the rule.
- **Description** is limited to 320px wide and uses muted grey. Use normal text colour, 17px.

## 3. Home page

- **Hero.** "Dress sharp." and one button is right. The image shows `products[0]`, which may be any product, so it can change when you add stock. Pick a fixed hero product or use the newest model photo (not the product-only photo).
- **Trust chips** "COD / HYD / LIVE" are code-like words. Replace with plain text: "Pay when it arrives", "Delivery in Hyderabad", "Track your order". The CLAUDE.md copy rule says plain wording.
- **Eyebrow** "New collection / 2026" is filler and will go out of date. Remove.
- **Section head** "01 New arrivals / 8 styles" uses a number and a count nobody needs. Use a heading "New arrivals".
- **Category tabs** are `<a href="#">` with a click handler. They should be `<button>`s (keyboard and screen reader), and they are hidden when there are 2 or fewer categories. The four categories are fixed (Shirts, Pants, T-Shirts, Shorts), so always show them.
- **Search placeholder** says "shirts, jeans, shorts". There is no "jeans" category. Use "Search shirts, pants, shorts".
- **Loading state** is plain "Loading…" text. Use 6 grey tiles so the page does not jump.
- **Errors.** A raw message (for example "fetch failed" when Supabase is paused) is shown to customers. Replace with "We could not load the shop. Please try again." plus a Retry button.
- **Mobile grid** is one column, full width, good. Two columns would show more products per screen; try it if the owner wants faster browsing. The reference store uses two.
- **Product tile.** Name is 12.8px uppercase, category is italic 12px. Make the name 17px, remove italics, keep price on the same row.

## 4. Header and navigation

- Burger button has no `aria-expanded`; menu does not close with Escape.
- Nav links are 13px uppercase with 8px padding (about 32px high, under the 44–52px touch size).
- On mobile the logo is centred and the bag is hidden in the menu. The bag is the main shopping action: show a bag link with the count in the header at all times.
- Logo height 46px on desktop, fine. Keep tie and wordmark together (already done via `Logo.tsx`).
- Dead code: header background `rgba(243,239,230,.9)` (beige) is overridden later by white.

## 5. Forms and checkout

- Inputs have `font: inherit` so they stay at 16px+ (no iOS zoom). Good.
- Labels are 11.5px uppercase muted grey. Make them 15–17px, normal case, dark text.
- Focus: inputs change border from `#e6e6e6` to black (weak). Add a 2px outline. Buttons and links have no visible focus style at all. Add `:focus-visible { outline: 2px solid #000; outline-offset: 2px }` globally.
- Pincode error says "we currently deliver only within Hyderabad". Say the real rule: "We deliver to pincodes 500001 to 500100." Show it while typing, not only after submit (the code already computes `pinBad`; check it is displayed next to the field).
- Phone: pattern error text "Valid 10-digit Indian mobile number" is a browser tooltip only. Show inline text.
- Checkout title is "Delivery details" but the payment method is not stated on the form. Add one line: "Pay when it arrives." above the button.
- Double-submit is guarded with `busy`; make sure the button shows "Placing order…".

## 6. Accessibility

- Contrast: `#707070` on white is 4.9:1 (passes for text 14px+, but not at the 10–12px sizes used now). Fix by raising sizes (see item 2).
- Status tags (`delivered`, `cancelled`, `out_for_delivery`) use pastel colours and rely on colour. The text is there, so fine; check they use the black/white theme instead of green/red/yellow (current colours are outside the fixed palette).
- Alert colours (`#fde8e6`, `#e3f5ea`, `#eef3ff`) and `--ok` green / `--bad` red are not in the fixed palette. Keep only for errors/success, or use black borders with plain text.
- No `prefers-reduced-motion` handling (animations to be deleted anyway).
- Product images in the grid use `alt={p.name}` and the link also contains the name, so screen readers read the name twice. Use `alt=""` on the tile image.
- Thumbnail buttons contain `alt=""` images and no label. Add `aria-label="Photo 2"`.
- Skip link and `<main>` landmark: check `layout.tsx`.

## 7. Code and maintenance (affects design consistency)

- `globals.css` has three stacked themes (neumorphic, then Wattashirt, then flat). Later rules cancel earlier ones with a long reset list. Delete the old layers and write one flat stylesheet. This stops regressions like the rounded badge.
- 49 inline `style={{ ... }}` props in components. Move repeated ones into classes.
- Unused CSS: `.pimg.alt`, `.look .price` hiding, `.thumbs`, `.thumb-edit` outside admin, `.pcard .sub` italics.
- Fonts: `layout.tsx` loads Syne, Manrope and Jost only. Inter and Fraunces are gone. Good.
- `.btn.accent` and `.btn.ghost` both exist. Rule: one button style. Keep primary (black) and one outline style only if needed.

## 8. Not checked yet

Cart, orders, order timeline, login/signup/reset, admin pages and the About/Contact/Returns/Privacy pages were not reviewed. Next step: run the site at 390px wide and go through browse → product → bag → checkout → order tracking, then repeat this audit on those pages.

## Suggested order of work

1. Sizes: 17px body, 52px buttons and inputs (items 1, 2).
2. Remove text over photos, gradient, animations, rounded badges (items 3–5).
3. Product page layout and wording (section 2).
4. Home copy, category buttons, loading and error states (section 3).
5. Focus styles and accessibility (section 6).
6. Clean up the CSS (section 7).

Per CLAUDE.md, show any layout change on the design canvas first and change the code after the owner picks one.
