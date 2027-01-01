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
- [x] Bento prices are in `src/data/cake-catalogue.ts` (`bento`), from the owner's own list; the fourth number in `cakePrices` replaces them. Do not show the internal calculation explanation to customers. The internal note was removed from the Bento enquiry UI.
- [x] Bento menu card uses `public/bento.webp`.
- [x] Bento menu CTA links to the dedicated Bento page (not a missing in-page anchor).
- [x] Cakes category photo selection changed from `fruit` to `fruitbox` in `src/data/categories.ts`.
- [x] Bento category illustration entry added to `src/lib/art.ts` so the category map satisfies TypeScript.
- [x] The homepage has no photo gallery; a button sends people to Instagram for recent deliveries. `/cakes/` keeps the full gallery, which "Make one like this" needs.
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
- [x] Owner app home is one list (Needs you now, Today, Tomorrow, Later). Each order shows one next-step button. Everything not needed every hour is in the More tab.
- [x] Order screen follows 5 numbered steps: Price, Confirmed, Baking, Ready, Given. Everything else is folded below.
- [x] Cart orders arrive with the price already added up by `cartOrder()` in `src/data/cake-catalogue.ts`. It reads the saved lines but uses our own prices, so changing the line format in `CakeCatalogue.astro` needs a matching change there (covered by a test).
- [x] Product-page reviews can be approved or deleted in Website, Reviews, and they send a phone alert. Before this they could never appear.
- [x] Cart no longer accepts an order for the same day (`noticeDays.cake`).
- [x] Bento picture is `public/bento.webp` (37 KB). The three original PNG files (6 MB) moved from `public/` to `originals/`.
- [x] Checked on a local copy: all 13 Bento prices, cart (refresh, quantities, saved order, WhatsApp text), full order from price to handover.
- [x] Bento cakes go into the same cart (owner's decision), so orders are saved and priced in the owner app. `BentoEnquiry.astro` (on the Bento page) writes the cart; `cartOrder()` reads the `Bento ` / `बेंटो ` prefix.

## Immediate pending work — do these before adding features

### Money, stock and the five-tab owner app, 1 January 2027
- [x] `money` is one book: `order` lines are written by `changeOrder()` whenever `paid` changes (the difference, so book and order always agree), `sale` and `spend` lines by the owner. Money counts on the day it came, not the order's date. Payments from before were filled in by the migration.
- [x] Cake form colour is a text box. `colourWords()` turns codes from older links and repeat orders into names.
- [x] `repeats`: `writeRepeats()` runs every morning and after a save, and catches up on missed days. Each month is written once; a deleted line does not come back.
- [x] `src/lib/shopping.ts`: needs = recipe per pound (per cake for pieces and packets) x confirmed or baking orders due within 7 days. Orders without a readable weight are listed, not guessed.
- [x] Refund (`refund()`): a minus line on its day; paid and price both go down, so the customer is not asked again. Deleting a payment line makes that amount unpaid again. A cancelled order keeps its price.
- [x] An order's line can only change its day; the amount is changed on the order. Deleting an order or customer removes its money lines, and the app says so first.
- [x] `stock`: buying adds the quantity and writes the spending in one step; deleting that spending takes the quantity back out. Orders do not reduce stock by themselves; the owner writes what is left.
- [x] Screens open with `go()` and end with `close()`. `trail` remembers the screens below, so Back is always one step.
- [x] The phone hero hides "Design your cake" (it is in the bottom bar) and the second half of a festival greeting.
- [ ] Not yet tried on the owner's own phone.

### Cart and special cakes, 1 January 2027
- [x] Cart rows are created by script, so their styles use `:global()` inside `CakeCatalogue.astro`. Without it they show as plain buttons.
- [x] Bento and custom cakes have their own section below the 13 cakes; the Bento card opens the Bento page. `/#cart` opens the cart.
- [x] `black-forest.webp` and `red-velvet.webp` arrived cut in half. The missing half was rebuilt by mirroring. Replace them when full photos are available.

- [x] Cake cards use radio buttons for weight (`.weights`), not a dropdown. The 13th card is wide because it is alone on its row.
- [x] `public/custom-cakes.webp` is made from three of the bakery's own cake photos (`anniv-ombre`, `chick`, `purplerose`).

- [x] "Make one like this" passes `?reference=` (own `/files/` or `/photo/` paths only). The form shrinks it to WebP or JPEG, because the order API refuses AVIF.

- [x] Cake and Bento pages have their own sharing pictures in `public/share/`, made by `scripts/share-cards.mjs` (no prices on them, so they cannot go out of date).

### Smoother ordering and coupons, 1 January 2027
- [x] Settings `cakePrices`, `cakesOff` and `coupons`. `/api/site` sends the first two, but for coupons only whether one is working: codes are never sent out.
- [x] `checkCart` in `worker/index.ts` adds up every cart order itself. It refuses flavours that are off, old prices and coupons that do not apply, and stores `details.total`, `details.coupon` and `details.off`. Later price changes never alter a placed order.
- [x] Coupon maximum is 90% of the order. Once-per-customer goes by phone number; cancelled orders do not count.
- [x] The cart keeps `dd-me`, `dd-orders` and (this visit only) `dd-placed` in the browser.

### Full walk-through, 1 January 2027
- [x] `CartLink.astro` shows the cart on pages without the catalogue. Pages that add to the cart send a `dd-cart` event.
- [x] The custom form and the owner's Flavours list start from `cakeCatalogue`. `src/data/flavours.ts` is now only for the short lines on the menu.
- [x] The menu uses `<CakeCatalogue special={false} />`, because Bento and custom cakes are already in its list.
- [x] `/api/product-review/photo` accepts up to 600 KB, so the page must run `shrink()` first.

- [x] Cake descriptions: `src/data/cake-about.ts`, replaced by the owner's `cakeAbout` setting. They describe the usual flavour and were not checked against her recipes.
- [x] Page sections: `.band` (with a `.wrap` inside) or `.sheet` is one container, `.band.bare` is a section whose parts are sheets. All in `src/styles/look.css`; do not put two topics in one container.

### P0 and P1: finished on 1 January 2027
- [x] Menu pictures, Bento links in both languages, all 13 Bento prices, cart, custom cake order (photo, saved order, order page, WhatsApp text) and owner screens checked on a local copy at phone size; all pages checked for broken links, overflow and accessibility.
- [x] Homepage cleanup confirmed: the old lead and the "Everything we make" section are gone. Texts no longer say that cake prices are unpublished.
- [ ] Alerts on the owner's real phone are not yet confirmed.
- [ ] Owner to confirm the 13 cake prices and the Bento formula.

### P2: launch readiness and owner inputs
- [ ] Confirm final domain choice and DNS/Cloudflare setup; current live URL remains workers.dev.
- [ ] Once domain is connected, update workflow `LIVE_URL`, verify canonical URLs and sitemap, then submit sitemap in Google Search Console.
- [ ] Update Google Business listing and Instagram bio with the final domain.
- [ ] Confirm how far the bakery delivers and lead times for non-cake products.
- [ ] Confirm weekly days off and full flavour/allergen information with the bakery.
- [ ] Get owner review of Hindi wording.
- [ ] Confirm FSSAI details if registered and whether the house number should be public.
- [ ] Get approval for Shruti profile/marketing photos and all customer cake photos.
- [ ] Decide policy for copyrighted cartoon character requests and review existing character-themed portfolio images before promotion.
- [x] Delivery charge by distance: rates in `src/config/business.ts` (`delivery`), sums in `src/lib/delivery.ts`. Distance is the straight line from the bakery × 1.3, because road distance needs a paid service. The server works out the charge; the public order page never shows the address or map point.
- [x] Cupcake boxes of 6 sold through the cart (`cupcakeBoxes` in `src/data/cake-catalogue.ts`; pictures are illustrations until real photos arrive). Cancel reasons in `src/lib/messages.ts`. Closed dates are the setting `closedDates`.
- [x] WhatsApp messages rewritten, short and clear, in `src/lib/messages.ts`. My bakery reloads itself when a new version is out, and shows renamed cakes under their new name everywhere.
- [x] UPI ID saved; first order DD-1001 recorded as paid and given.
- [x] SEO metadata, sitemap (54 pages), robots.txt, favicon and sharing picture checked. They follow `LIVE_URL` once the domain is connected.

## Important pricing and product facts

- The owner can change cake prices in the app (setting `cakePrices`); use `priced()` for live prices. Starting prices are in `src/data/cake-catalogue.ts` and the menu product data. Confirm exact source before changing.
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
