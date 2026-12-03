# Gentry – menswear store

Online menswear store for Hyderabad. Cash on delivery only. Delivery to pincodes 500001 to 500100.

## Stack
- `frontend/` – Next.js 14 (app router), runs on port 3000
- `backend/` – NestJS API, runs on port 4000, config in `backend/.env`
- `supabase/` – database schema (`schema.sql`); Supabase provides Postgres, Auth and the `product-images` storage bucket
- Never print or commit secrets (`backend/.env`, service-role key, SMTP password)

## Brand (use for all design work; colours and theme are fixed)

### Logo
Logo option 11, the tie: a solid tie shape on the left, then "GENTRY" in Jost 600 with wide letter spacing, with the small line "TAILORED FOR YOU" under it (Jost 400, spaced capitals).
- Colour: black `#000000` on white; white on black
- Keep the tie and the wordmark together; do not redraw or restyle them

Reference SVG (viewBox 0 0 400 240):
```svg
<path d="M95 62 H125 L132 82 L122 92 L142 172 L110 198 L78 172 L98 92 L88 82 Z" fill="#000000" transform="translate(0,-12)"/>
<text x="170" y="136" font-family="Jost" font-weight="600" font-size="58" fill="#000000" letter-spacing="3">GENTRY</text>
<text x="172" y="166" font-family="Jost" font-weight="400" font-size="14" fill="#000000" letter-spacing="7">TAILORED FOR YOU</text>
```

### Fonts
Pairing 2: **Syne** for headings and **Manrope** for body text and buttons.
- Syne: weights 700 and 800, tight letter spacing (about -0.03em) on large headings
- Manrope: weights 400, 500 and 700
- Load both with the Google Fonts stylesheet or `next/font/google`; remove Inter and Fraunces from the pages when the redesign is built
- The logo wordmark stays in Jost (above)

### Colours (fixed by the owner; do not change)
Matched to the reference site the owner chose (zara.com/in/en/man-new-in-l711.html): pure white and pure black.
- White `#ffffff` (page background)
- Black `#000000` (text, buttons, footer, logo)
- Light grey `#f5f5f5` (cards and image backgrounds), lines `#e6e6e6`, muted text `#707070`
- Flat only: no gradients, no soft shadows, square corners (0 radius), thin 1px lines
- Small, light, uppercase navigation text. Syne and Manrope stay as the fonts
- Do not copy the reference site's logo, name, photos or layout 1:1; only the colour and mood

## Design rules
- Simple and fast for every age group: body text 17px or larger, buttons at least 52px tall, one button style, one main action per section
- Plain wording, for example "Pay when it arrives."
- Photo order per product: the FIRST photo is the product-only picture (shown on the home grid, bag and orders); the photos after it show a person wearing it and appear first on the product page. Keep this order when uploading
- Shop grid tiles are light grey (#efefef) like the reference store: product-only photos should be shot on a plain white or light grey background (CSS blends white into the grey tile)
- Real product photos lead; no captions or text over faces of products
- Mobile first: the customer site must work on phones (390px wide)
- Admin users see only the Admin area (no Shop, Bag or My orders)
- Categories are exactly: Shirts, Pants, T-Shirts, Shorts

## Design previews
Decision (owner): the current landing page (home page hero and shop) stays as it is. Directions A to G on the canvas are references only; do not rebuild the home page unless the owner asks.

Landing page directions, font options and logo ideas live on the Claude design canvas (https://claude.ai/artifact/DC1PMfwuaoMUe1HFM1w4RD). Show new designs there first and change the code only after the owner picks one.

## Data notes
- Sample products have descriptions starting with `[SAMPLE]` and Unsplash photo links; replace them with real photos before launch
- Email sending needs a valid Gmail app password and a real `ADMIN_EMAIL` in `backend/.env`

## Design skills and tools (use them for every design task)
The owner has given these two GitHub links once. Do not ask for them again: at the start of any design, redesign, font or logo task, read the files below yourself (WebFetch, or `curl` on the raw link) and follow them.
- Taste skill: https://github.com/leonxlnx/taste-skill (instructions: https://raw.githubusercontent.com/leonxlnx/taste-skill/main/skills/taste-skill/SKILL.md)
- Fontpool: https://github.com/travisvaleri/fontpool (instructions: https://raw.githubusercontent.com/travisvaleri/fontpool/main/SKILL.md)

### Taste skill (design-taste-frontend)
Source: https://github.com/leonxlnx/taste-skill (read its SKILL.md from the repo; it is not installed locally). Apply it to every new page, component or redesign:
- One idea per section, one section per screen; equal margins on all edges
- Plain, short copy; no filler, no buzzwords
- One button style; flat colours; no decorative effects
- No captions under images; real photos lead
- Brand colours, fonts and logo in this file always win over the skill's defaults

### Fontpool (font search)
Source: https://github.com/travisvaleri/fontpool (an MCP server plus SKILL.md; searches 2,168 families from Fontshare, Fontsource and Google, with category, use-case tags and variable axes, and downloads self-hosted woff2 files).
- Before choosing or changing any font, consult fontpool instead of guessing; do not default to Inter or Roboto
- Current fonts are fixed (Syne for headings, Manrope for body, Jost for the logo). Only look for new fonts when the owner asks
- Fontpool is configured for this project in `.mcp.json` (runs `npx -y fontpool`; needs Node 20 or newer, no API keys). In the desktop app it loads in a new session after the owner approves the project server. If its tools are still missing, say so, and pick only from Google Fonts so previews still load

- Contact page reads `NEXT_PUBLIC_SUPPORT_EMAIL` and `NEXT_PUBLIC_SUPPORT_PHONE` from `frontend/.env.local`; the About, Returns and Privacy texts are drafts the owner must review
- Password reset needs `http://localhost:3000/reset` (and the live site address + `/reset`) in Supabase, Authentication, URL Configuration, Redirect URLs
- If the shop shows "fetch failed", the Supabase project may be paused: open the Supabase dashboard and restore it

## Running the site
- The owner may run the site in production mode (`npm run build` then `npm start`, backend `dist/main`). Production does not pick up code changes: after any change, rebuild both (`npm run build` in `backend` and `frontend`) and restart both, otherwise the owner will not see the change
- Email works with a Gmail app password in `backend/.env` (`SMTP_PASS`). Never repeat that value in chat or in files outside `.env`
