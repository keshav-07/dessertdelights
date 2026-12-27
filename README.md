# Dessert Delights

Website for Dessert Delights, a homemade vegetarian bakery in Naugachhia, Bihar.
Static pages built with [Astro](https://astro.build), with a small Cloudflare Worker and D1 database behind them for orders, payments, reviews and the owner's page. Everything fits the free plans.

## Run it

Needs Node 22.18 or newer.

| Command | What it does |
| --- | --- |
| `npm install` | Install once |
| `npm run dev` | Work on it at `localhost:4321` |
| `npm test` | Test the order message, dates, reminder and cake drawing |
| `npm run build` | Check types and build into `dist/` |

## The order system

| Part | Where |
| --- | --- |
| Owner's page, at `/admin/` | `src/admin/app.ts`, `src/pages/admin.astro` |
| Customer's order page, at `/order/#code` | `src/pages/[...lang]/order.astro` |
| Service (every `/api/` and `/photo/` address) | `worker/index.ts` |
| Phone alerts (free web push; the signing key makes itself) | `worker/alerts.ts`, `public/admin/sw.js` |
| Order steps and WhatsApp wording | `src/lib/shop.ts` |
| Putting the owner's changes on the pages | `src/lib/live.ts` |
| Database tables | `migrations/` (add a new file, never edit an old one) |

The owner changes cakes, prices, words, pictures, flavours, full days and UPI details at `/admin/`. What she saves replaces what is in the code.
A payment counts only when the owner says the money arrived. Customers pay her UPI ID directly; the website never handles money.
Every morning at 7 in India the service sends the day's summary and clears out unused photos.
WhatsApp messages stay one-tap and free: do not add the paid WhatsApp API unless the owner asks.
Pages work without the service: if it is down, orders still go through on WhatsApp.

To try it locally: put `ADMIN_KEY=some-long-password` in `.dev.vars`, then `npm run build`, `npx wrangler d1 migrations apply dessertdelights --local` and `npx wrangler dev`.

## Change things

| To change | Edit |
| --- | --- |
| Phone, WhatsApp, hours, address, order notice, fully booked dates | `src/config/business.ts` |
| Cake photos and captions | `src/data/portfolio.ts`, photos in `src/assets/cakes/` |
| Price list | `src/data/products.ts` |
| Menu categories | `src/data/categories.ts` |
| Live cake colours, shapes and occasions | `src/lib/cake.ts` |
| WhatsApp message wording | `src/lib/order.ts` |
| Colours, type and buttons | `src/styles/global.css` |

Every page exists in English and Hindi. Wording sits side by side as `t('English', 'हिन्दी')`.

Photos must be the bakery's own work. Backgrounds may be removed; the cake itself is never retouched.
Do not publish a customer's name without permission.

## Publish

Every push to `main` runs `.github/workflows/deploy.yml`: test, build, prepare the database, deploy, then check the live pages.
If a test or the build fails, the live site stays as it was.

- Live address: <https://dessertdelights.dessertdelights100.workers.dev>
- Cloudflare: the Worker `dessertdelights` in the account used only for this bakery.
- GitHub Actions secrets: `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit and D1: Edit, this account only), `CLOUDFLARE_ACCOUNT_ID` and `ADMIN_KEY` (the password for `/admin/`, 12 letters or more; changing it signs every phone out).
- The site is open to search engines. To move to another address, change `LIVE_URL` in the workflow: canonical links, the sitemap and the QR codes all follow it. Printed cards keep the old address.

`/box-card/` is a print-ready sheet of QR cards for cake boxes.
