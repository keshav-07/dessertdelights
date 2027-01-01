# Project status and AI-agent handoff

Last updated: 1 January 2027  
Repository: `keshav-07/dessertdelights`  
Branch: `main`  
Latest commit at time of writing: `12597dac46c18e26ec594c4f4e2b43f9c470cb75` — Add Bento Cakes flavour page  
Production URL: https://dessertdelights.dessertdelights100.workers.dev

This file is the current handoff for AI coding agents and contributors. Read it before changing the project. Verify the live repository and latest GitHub Actions state before assuming anything here is still current.

## Product and brand

- Brand name is **Dessert Delights** (plural, exact spelling).
- Home-based bakery in Naugachhia, Bihar.
- Premium, elegant, minimal visual identity; mobile-first.
- English and Hindi pages.
- Customers order through WhatsApp. Do not add a paid WhatsApp API unless the owner explicitly asks.
- Stack: Astro + TypeScript, Cloudflare Worker and D1. GitHub Actions deploys to Cloudflare.
- The website's production URL is currently the workers.dev URL above.
- Never change product prices without explicit confirmation from the owner.
- Only publish bakery-owned product photos. Do not publish customer names without permission.

## Current state — completed and committed

### Website and catalogue
- [x] Astro website with English and Hindi routes.
- [x] Cake catalogue containing 13 regular cake flavours, product images and confirmed 1/2/3-pound prices.
- [x] Cake cart with quantity controls and localStorage persistence.
- [x] Cart checkout collects customer name, WhatsApp number and required date; submits order data to `/api/orders`, then prepares a WhatsApp message after successful save.
- [x] Custom cake designer/enquiry flow at `/[...lang]/custom-cakes/`; preserve its existing API and WhatsApp behaviour.
- [x] Menu page at `/[...lang]/menu/` with category cards and filters.
- [x] Bento Cakes category and a dedicated page at `/[...lang]/bento-cakes/`.
- [x] Dedicated Bento page shows all 13 flavours, flavour-specific photos and prices, a flavour selector and an Add to cart button.
- [x] Bento price helper exists in `src/data/cake-catalogue.ts`: half of the 1-pound cake price plus ₹50. Do not show the internal calculation explanation to customers. The internal note was removed from the Bento enquiry UI.
- [x] Bento menu card uses `public/bento.webp`.
- [x] Bento menu CTA links to the dedicated Bento page (not a missing in-page anchor).
- [x] Cakes category photo selection changed from `fruit` to `fruitbox` in `src/data/categories.ts`.
- [x] Bento category illustration entry added to `src/lib/art.ts` so the category map satisfies TypeScript.
- [x] Recently Delivered Orders heading is present in the homepage source.
- [x] Reviews, ordering steps, Shruti profile and visit/contact sections are present on the homepage.
- [x] Gallery, menu and catalogue assets exist in the repository.

### Order backend and owner tools
- [x] Cloudflare Worker API and D1 order storage.
- [x] Customer order tracking page with secret order link.
- [x] Owner/admin page and guide, calendar, order management and payment status handling.
- [x] Existing web-push phone alert system; do not describe it as a direct WhatsApp admin message unless separately implemented and verified.
- [x] Customer WhatsApp message remains one-tap/manual; no paid WhatsApp API.
- [x] Existing custom cake enquiry and regular cart checkout use the established `/api/orders` endpoint.
- [x] Migrations are in `migrations/`; add a new migration file rather than editing an applied old migration.

### CI and deployment
- [x] CI and Deploy passed for latest commit `12597dac46c18e26ec594c4f4e2b43f9c470cb75` at the last check on 31 Dec 2026.
- [x] Deploy workflow completed successfully and its live-site check passed.
- [x] Previous failures on older commits were resolved; treat them as historical, not current blockers.
- Latest CI: https://github.com/keshav-07/dessertdelights/actions/runs/52847228931
- Latest Deploy: https://github.com/keshav-07/dessertdelights/actions/runs/52847228587

### Update, 1 January 2027: owner app, hero and QA
- [x] Phone hero is about half a screen: words beside the cake, buttons side by side, cakes for sale visible without scrolling.
- [x] Hero cake builds itself: `src/components/HeroCake.astro` splits `src/assets/hero-cake.svg` by its `layer-` groups and animates only position, size and opacity. Keep those group names when editing the drawing.
- [x] Owner app home is one list (Needs you now, Today, Tomorrow, Later). Each order shows one next-step button. Calendar, ready replies, numbers and the guide are under "More tools".
- [x] Order screen follows 5 numbered steps: Price, Confirmed, Baking, Ready, Given. Everything else is folded below.
- [x] Cart orders arrive with the price already added up by `cartOrder()` in `src/data/cake-catalogue.ts`. It reads the saved lines but uses our own prices, so changing the line format in `CakeCatalogue.astro` needs a matching change there (covered by a test).
- [x] Product-page reviews can be approved or deleted in Website, Reviews, and they send a phone alert. Before this they could never appear.
- [x] Cart no longer accepts an order for the same day (`noticeDays.cake`).
- [x] Bento picture is `public/bento.webp` (37 KB). The three original PNG files (6 MB) moved from `public/` to `originals/`.
- [x] Checked on a local copy: all 13 Bento prices, cart (refresh, quantities, saved order, WhatsApp text), full order from price to handover.
- [x] Bento cakes go into the same cart (owner's decision), so orders are saved and priced in the owner app. `BentoEnquiry.astro` writes the cart and sends a `dd-cart` event; `cartOrder()` reads the `Bento ` / `बेंटो ` prefix.

## Immediate pending work — do these before adding features

### P0: visual and functional QA
- [ ] Open production site on mobile and desktop and verify the Cakes menu image is attractive and correctly framed.
- [x] Verify the Bento photo loads from `/bento.webp` on the menu card and dedicated Bento page.
- [ ] Test every Bento CTA/link from homepage/menu and verify it opens the correct language-specific Bento page.
- [x] Test all 13 Bento flavours: displayed price, selector update, WhatsApp message flavour and amount.
- [ ] Confirm the Bento price calculation and displayed values are correct with the bakery owner; current calculation is half of the 1-pound price + ₹50.
- [x] Test regular cake cart end-to-end: add/remove items, quantities, refresh persistence, validation, order creation, D1 record, customer WhatsApp content.
- [ ] Test custom cake enquiry end-to-end, including database save, tracking URL and WhatsApp.
- [ ] Verify owner/admin alert delivery; distinguish push notifications from WhatsApp.
- [ ] Check English and Hindi pages, mobile layouts, image loading, navigation and broken links.

### P1: reconcile homepage and README content
- [ ] Re-check the homepage source and live site against the owner's requested cleanup. Earlier inspection found a discrepancy: the source still had the old `home.lead` promotional copy and the old “Everything we make” section in a prior snapshot. A later fetch showed the homepage with the “Recently Delivered Orders” heading and no visible “Everything we make” block. Verify current main and live output before claiming cleanup is complete.
- [ ] Owner requested removal of the phrase “Eggless, and made in any shape or colour, you ask for.” and the “Everything we make” section. Preserve eggless/vegetarian information on other pages unless owner asks for site-wide removal.
- [ ] Ensure homepage intro copy is short and appealing.
- [ ] Review all prices and product names against owner-approved catalogue; do not silently edit prices.
- [ ] Reconcile the older README To do list below: remove retired product categories (cake pops, cakesicles, macarons) from pending photo requests if no longer sold; update outdated statements that prices are not shown, since regular cake prices are currently displayed.

### P2: launch readiness and owner inputs
- [ ] Confirm final domain choice and DNS/Cloudflare setup; current live URL remains workers.dev.
- [ ] Once domain is connected, update workflow `LIVE_URL`, verify canonical URLs and sitemap, then submit sitemap in Google Search Console.
- [ ] Update Google Business listing and Instagram bio with the final domain.
- [ ] Confirm delivery area, delivery charges and lead times for non-cake products.
- [ ] Confirm weekly days off and full flavour/allergen information with the bakery.
- [ ] Get owner review of Hindi wording.
- [ ] Confirm FSSAI details if registered and whether the house number should be public.
- [ ] Get approval for Shruti profile/marketing photos and all customer cake photos.
- [ ] Decide policy for copyrighted cartoon character requests and review existing character-themed portfolio images before promotion.
- [ ] Test ₹1 payment/UPI and owner alerts only with the owner's approval.
- [ ] Review SEO metadata, sitemap, robots.txt, favicon, social sharing preview and contact details.

## Important pricing and product facts

- Regular cake prices are maintained in `src/data/cake-catalogue.ts` and the menu product data. Confirm exact source before changing.
- Bento flavours are derived from the regular cake catalogue. Bento price helper is `bentoPrice(onePoundRupees)`.
- Bento enquiry component: `src/components/BentoEnquiry.astro`.
- Bento page: `src/pages/[...lang]/bento-cakes.astro`.
- Bento hero/menu image: `public/bento.webp` (original: `originals/bento-gift-box.png`).
- Category image mapping: `src/data/categories.ts`; category photo component: `src/components/CategoryPicture.astro`.
- Category SVG artwork: `src/lib/art.ts`.

## Key project paths

| Area | Files |
|---|---|
| Homepage | `src/pages/[...lang]/index.astro` |
| Menu/category cards | `src/pages/[...lang]/menu.astro` |
| Bento page | `src/pages/[...lang]/bento-cakes.astro` |
| Bento selector/Add to cart | `src/components/BentoEnquiry.astro` |
| Regular cake catalogue | `src/components/CakeCatalogue.astro` |
| Cake catalogue data and Bento pricing | `src/data/cake-catalogue.ts` |
| Menu categories | `src/data/categories.ts` |
| Category images | `src/components/CategoryPicture.astro`, `src/data/portfolio.ts` |
| Category illustrations | `src/lib/art.ts` |
| Business phone, WhatsApp, hours, notice periods | `src/config/business.ts` |
| Order API | `worker/index.ts` |
| Push alerts | `worker/alerts.ts` |
| Database schema | `migrations/` |
| Owner/admin UI | `src/admin/`, `src/pages/admin.astro` |
| Deployment workflow | `.github/workflows/deploy.yml` |

## Working rules for AI agents

1. Read this handoff and the relevant source files before editing.
2. Inspect current `main` and latest GitHub Actions; this document can become stale.
3. Make focused, minimal changes. Do not refactor unrelated code.
4. Preserve existing order API, D1 schema, tracking, push alerts and WhatsApp flows unless explicitly asked to change them.
5. Do not change prices, lead times, phone numbers, business details or product availability without owner confirmation.
6. Maintain English/Hindi parity for customer-facing pages.
7. Test with `npm test` and `npm run build`; inspect workflow logs on failure.
8. Commit to `main` only when the task explicitly asks for repository changes. Do not claim live success until Deploy and live-site check pass.
9. Report commit SHA, what changed, tests and deployment state.
10. Never invent a file path or claim a feature is live without verifying it.

## Local development

Requires Node 22.18 or newer.

```bash
npm ci
npm test
npm run build
npm run dev
```

See the main README below for local Worker/D1 setup and deployment secrets.
