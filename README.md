# Dessert Delights

> **AI-agent / contributor handoff:** Read [`PROJECT_STATUS.md`](PROJECT_STATUS.md) first for the current implementation status, completed work, pending QA, key files, recent CI/deploy results and project rules. Keep that file updated as work progresses.

Website for Dessert Delights, a homemade vegetarian bakery in Naugachhia, Bihar.
Static pages built with [Astro](https://astro.build), with a small Cloudflare Worker and D1 database behind them for orders, payments, reviews and the owner's page. Everything fits the free plans.

## To do

This is the owner-input and longer-term checklist. For the authoritative current engineering status and immediate QA priorities, see [`PROJECT_STATUS.md`](PROJECT_STATUS.md). Keep both lists in sync when completing or adding work.

### Now: needs the bakery
- [ ] Shruti reads the 13 cake descriptions and corrects any that differ from her recipe (Cakes, tap a cake, What is in it)
- [ ] Alerts: turn them on with Shruti's phone and send a test alert (the button on the Orders page)
- [ ] Confirm the 13 cake prices (change any of them in the app under Cakes, Prices)
- [ ] Choose weekly days off (Orders, Calendar)
- [ ] How many people 1 kg really serves (Website, Cake size guide; 10 for now)
- [ ] Allergens for each flavour
- [ ] Full photos of the black forest and red velvet cakes (the files we got were cut in half, so one half is mirrored)
- [ ] Photos in daylight: rasmalai cake, a cut slice, Shruti's hands decorating
- [ ] Photos of glass cakes, dora cakes, cookies, cheesecakes and hampers (drawings for now)
- [ ] First discount code: how much, until when (More, Coupons)
- [ ] How far we deliver (beyond 20 km the website says we will tell the customer), and how early to order items other than cakes
- [ ] Should the house number be shown?
- [ ] FSSAI number, if registered
- [ ] A Hindi speaker reads the Hindi pages once (mistakes corrected on 1 January 2027)
- [ ] Buy the domain (suggested: dessertdelightsbakery.in, free on 28 December 2026), connect it, then connect Google Search Console and submit the sitemap
- [ ] Put the new link on the Google listing, the Instagram bio and in `marketing/captions.md`, then post the launch posts
- [ ] Shruti's OK for the "Meet Shruti" post
- [ ] Scan one printed box card before printing a batch
- [ ] Decide what to say when customers ask for cartoon characters (Mickey and others are protected)
- [ ] Decide on the two cakes with cartoon characters (`castle`, `twotheme`): a copyright complaint is possible
- [ ] Original logo files in full size (the repo has 480 px copies)

### Later
- [ ] Wedding cakes page, once there are real wedding cake photos
- [ ] Print QR cards in number, only after the domain is connected
- [ ] Prices for brownies, cupcakes and the other treats, if the bakery wants to show them
- [ ] Limit on orders per day (skipped for now: the owner marks full days herself)
- [ ] Automatic WhatsApp messages, only if a free way appears
- [ ] By December 2027: 2028 dates for the festivals that move (Holi, Eid, Rakhi, Janmashtami, Ganesh Chaturthi, Durga Puja, Diwali, Chhath) in `src/lib/festival.ts`

### Done
- [x] What each cake is made of: a short line on every card and a description on its page, in both languages, editable in the owner's app
- [x] Delivery charge: ₹30 up to 2 km, then ₹20 for each km after that, worked out from the customer's location when they tap the button; address, distance, charge and a map button in the order details
- [x] Cupcakes in boxes of 6 (assorted vanilla ₹300, chocolate fudge ₹350, chocolate truffle ₹400) on the homepage, Menu page and in the cart; price and on/off switch in My bakery
- [x] Cancelling an order asks for the reason, shows the message first and politely offers another date; the same reasons are ready replies
- [x] "Close the bakery" in the calendar: customers cannot choose those days and every page says the bakery is closed
- [x] Muffins, dessert jars and pastries removed from the menu (owner's request)
- [x] Cakes on the Menu page shows the vanilla cake
- [x] Bento cakes and Customise your cake each have their own container on the homepage
- [x] All WhatsApp messages rewritten: short, the order at a glance, what is left to pay, where to pick up, one link (English and Hindi)
- [x] My bakery updates itself when a new version is out, and shows a cake's new name everywhere, old orders and stock included
- [x] Whipped ganache is now called Chocolate fudge; old links, carts and orders still work
- [x] Every section on every page sits in its own rounded container on a deeper pink page; "Follow us on Instagram for daily updates and offers" on the homepage and in every footer
- [x] Bento cakes: the owner's own prices (₹300 to ₹400), shown as mostly 250-300 g, and changeable in the app beside the 1, 2 and 3 pound prices
- [x] Homepage: the title hangs in a gold frame that swings once as the page opens, the cake list is called "Menu", and an Instagram button replaces the "Recently delivered" photos
- [x] Full walk through every page and the owner's app (1 January 2027): review photos of any size are made light before sending, the custom cake form offers all 13 flavours, the baking list total counts cart cakes, switched-off flavours leave the custom form too, a cart bar on every page, weight buttons with prices on flavour pages, tap a flavour on the Bento page, and out-of-date wording corrected
- [x] Coupon codes: made in the owner's app (More, Coupons) in percent or rupees, with a smallest order, last day and once per customer. The coupon box shows in the cart only while a code is working. No code has been made yet
- [x] Cart: "Order placed" message with the order number, tracking for cart orders, name on the cake, pickup or delivery, time, one-tap dates, and name and number remembered on the customer's phone
- [x] Owner's app: change cake prices, switch a flavour off and on, search orders
- [x] Flavour pages on phones: price and "Add to cart" are on the first screen
- [x] Same-day orders: the cart starts on tomorrow, the custom form 2 days ahead, and customers can pick today (until 9 PM); the owner gets a "Needed today" order to accept or decline
- [x] Owner app home page: greeting card with today's figures, four quick buttons, and Open and Finished as tabs
- [x] Owner app: full-size logo icon for the phone, logo in the header, its own alert symbol
- [x] Cake form: the colour is typed in the customer's own words, no colour buttons; round and one tier are chosen to begin with
- [x] Monthly costs: written once, added to spending every month on their day
- [x] Shopping list from the next 7 days of confirmed orders, once the owner writes what a 1-pound cake uses (the app never guesses a recipe)
- [x] Refunds and deleting any earning, with the order kept right
- [x] Money tab: what came in, what was spent and what is left, by day, by month and by kind of spending; still to collect; Excel download
- [x] Stock tab: what is left, a "buy soon" list for WhatsApp, and buying that writes the spending too
- [x] Owner app in five tabs (Orders, Money, Stock, Cakes, More); Back always returns to the screen before; guide and PDF redone in 8 steps
- [x] Calmer homepage hero on phones: title, one short line, two buttons
- [x] Hindi pages read through and corrected (spelling, grammar, "आपका कार्ट", and titles that could be misread)
- [x] "How ordering works" moved between the cakes and the delivered orders, in its own maroon panel
- [x] Each cake's link shows its own picture when shared on WhatsApp. After changing a cake photo, run `node scripts/share-cards.mjs`
- [x] "Make one like this" adds that cake's photo to the order form, and it goes to the bakery with the order
- [x] Cake cards redesigned: one-tap weights (1, 2, 3 pound), clear + and − buttons, cleaned photos; a new picture of three real cakes for custom cakes
- [x] Cart redesigned with pictures and aligned buttons; Bento and custom cakes in their own section; black forest and red velvet pictures made whole
- [x] UPI ID saved, and the first test order (DD-1001) followed to "paid in full" and "given"
- [x] Questions, menu and ordering steps reworded for the cart and the published cake prices; products no longer sold removed from the texts
- [x] Homepage cake that builds itself (tiers drop, drip pours, roses bloom, hearts burst), replays on a tap, about 1 KB more, still for people who ask for less motion
- [x] Bento cakes can be added to the cart, so their orders are saved with the price filled in
- [x] Simpler owner app: one list by what comes first, five numbered steps, prices of cart orders filled in, advance and payments by one tap
- [x] Short homepage hero on phones; lighter Bento picture (2.3 MB to 37 KB); cart asks for at least 1 day; cake-page reviews can be approved in Website, Reviews
- [x] The advance is asked for once, with the price; never after money has come, the order is confirmed, or the advance is 0
- [x] Customers show cake photos first instead of a sketch, the bakery can send pictures back on the order, and Home is in the phone bar
- [x] On phones, the cake picture scrolls away in both steps of the cake form
- [x] One-page guide for the owner (`/admin/guide/`, PDF in `marketing/`), launch posts with captions, speed check on a slow phone
- [x] Photos in the order form, calendar, weekly day off, finished cake photo, price helper, ready replies, customer notes, ingredient costs, box slip, date change requests
- [x] Festival looks (automatic, or chosen by the owner), idea to cake, sales numbers, photo background clean-up
- [x] Cake shortlist, size guide, same cake as last time, pages for birthdays, anniversaries and baby showers
- [x] Orders, payments, reviews, phone alerts, baking list and the owner's page
- [x] Meet Shruti, real Google reviews, location button on every phone screen, safety page
- [x] Strawberry cream look, cartoon cake on the homepage, logo in the browser tab
- [x] English and Hindi, cake form, WhatsApp order, yearly reminder, printable QR cards
- [x] 28 real cake photos; families agreed to names showing
- [x] Automatic deployment to Cloudflare, search listing on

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
| Money book and stock: sums, and the tables | `src/lib/money.ts`, `migrations/0004_money_stock.sql`, `migrations/0005_repeat_recipe.sql` |
| Shopping list from orders | `src/lib/shopping.ts` |
| Owner's page, at `/admin/` | `src/admin/app.ts`, `src/pages/admin.astro` |
| Customer's order page, at `/order/#code` | `src/pages/[...lang]/order.astro` |
| Service (every `/api/` and `/photo/` address) | `worker/index.ts` |
| Phone alerts (free web push; the signing key makes itself) | `worker/alerts.ts`, `public/admin/sw.js` |
| Order steps and WhatsApp wording | `src/lib/shop.ts` (steps), `src/lib/messages.ts` (wording) |
| Putting the owner's changes on the pages | `src/lib/live.ts` |
| Coupon sums and rules | `src/lib/coupon.ts` |
| Live prices, the remembered name and order links | `src/lib/cart.ts` |
| Festival dates and decorations | `src/lib/festival.ts` |
| Photo background clean-up (runs on her phone; U-2-Net small, Apache 2.0) | `src/admin/cutout.ts`, `public/admin/cake-cutter.onnx` |
| Database tables | `migrations/` (add a new file, never edit an old one) |

The owner changes cakes, prices, words, pictures, flavours, full days and UPI details at `/admin/`. What she saves replaces what is in the code.
A payment counts only when the owner says the money arrived. Customers pay her UPI ID directly; the website never handles money.
Every morning at 7 in India the service sends the day's summary and clears out unused photos. Photos customers add are deleted 90 days after the order date.
Customers do not log in: the WhatsApp number groups their orders, and each order opens with its own secret link.
WhatsApp messages stay one-tap and free: do not add the paid WhatsApp API unless the owner asks.
Pages work without the service: if it is down, orders still go through on WhatsApp.

To try it locally: put `ADMIN_KEY=some-long-password` in `.dev.vars`, then `npm run build`, `npx wrangler d1 migrations apply dessertdelights --local` and `npx wrangler dev`.

## Change things

| To change | Edit |
| --- | --- |
| Phone, WhatsApp, hours, address, order notice, fully booked dates | `src/config/business.ts` |
| Cake photos and captions | `src/data/portfolio.ts`, photos in `src/assets/cakes/`, untouched originals in `originals/` (not published on the website) |
| Cake prices | In the owner's app: Cakes, Cake prices. The starting prices are in `src/data/cake-catalogue.ts` |
| Price list of other items | `src/data/products.ts` |
| Menu categories | `src/data/categories.ts` |
| Cake colours, shapes and occasions | `src/lib/cake.ts` |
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
