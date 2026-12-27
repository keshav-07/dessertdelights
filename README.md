# Dessert Delights

Website for Dessert Delights, a homemade vegetarian bakery in Naugachhia, Bihar.
Static pages built with [Astro](https://astro.build). No server, database or paid service.

## Run it

Needs Node 22.18 or newer.

| Command | What it does |
| --- | --- |
| `npm install` | Install once |
| `npm run dev` | Work on it at `localhost:4321` |
| `npm test` | Test the order message, dates, reminder and cake drawing |
| `npm run build` | Check types and build into `dist/` |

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

Every push to `main` runs `.github/workflows/deploy.yml`: test, build, deploy, then check the live pages.
If a test or the build fails, the live site stays as it was.

- Live address: <https://dessertdelights.dessertdelights100.workers.dev>
- Cloudflare: the Worker `dessertdelights` in the account used only for this bakery.
- GitHub Actions secrets: `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, this account only) and `CLOUDFLARE_ACCOUNT_ID`.
- The site is open to search engines. To move to another address, change `LIVE_URL` in the workflow: canonical links, the sitemap and the QR codes all follow it. Printed cards keep the old address.

`/box-card/` is a print-ready sheet of QR cards for cake boxes.
Fully booked dates and the content are baked in at build time, so push a change to update them.
