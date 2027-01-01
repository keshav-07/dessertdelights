/** The bakery's service: orders, status, payments, reviews and the owner's page. Every other address is a plain static file. */
import { spotOf, tripTo } from '../src/lib/delivery.ts';
import { alertKey, alertPhones, isPhone } from './alerts.ts';
import { cakeCatalogue, cartOrder, cupcakeBoxes, cupcakesOf, flavourOf, priced, soldNames } from '../src/data/cake-catalogue.ts';
import { cleanCode, couponOff, isCoupon, isLive, type Coupon } from '../src/lib/coupon.ts';
import { spendKinds, tidy, units } from '../src/lib/money.ts';
import { canMove, cleanPhone, isDayOff, isStatus, orderNo, rupees, type Offer, type Wish } from '../src/lib/shop.ts';

interface Statement { bind(...v: unknown[]): Statement; first<T = Row>(): Promise<T | null>; all<T = Row>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
export interface Database { prepare(sql: string): Statement; batch(s: Statement[]): Promise<unknown> }
export interface Env { DB: Database; ADMIN_KEY?: string; SITE?: string; ASSETS?: { fetch(r: Request): Promise<Response> } }
interface Later { waitUntil(p: Promise<unknown>): void }
type Row = Record<string, any>;
type Body = Record<string, unknown>;

class Problem extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }
const reply = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra } });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
const money = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 1_000_000) throw new Problem(400, 'Write the amount as a whole number of rupees.');
  return n;
};
const flag = (v: unknown) => (v ? 1 : 0);
const stamp = () => new Date().toISOString();
/** Today in India, whatever the server's clock is set to. */
export const today = (now = Date.now()) => new Date(now + 5.5 * 3600_000).toISOString().slice(0, 10);
const isDate = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(`${s}T00:00Z`).toISOString().startsWith(s);
const random = (bytes = 16) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Settings visitors may see. Everything else in the table stays on the owner's page. */
const openSettings = ['texts', 'fullDates', 'flavours', 'news', 'newsHi', 'pictures', 'sections', 'questions', 'perKg', 'festival', 'stories', 'daysOff', 'openDates', 'closedDates', 'cakePrices', 'cakesOff', 'cakeAbout'];
const allSettings = [...openSettings, 'upi', 'payee', 'advance', 'replies', 'coupons'];

async function settings(db: Database): Promise<Row> {
  const { results } = await db.prepare('SELECT key, value FROM settings').all();
  return Object.fromEntries(results.map((r) => [r.key, JSON.parse(r.value)]));
}
async function readBody(request: Request): Promise<Body> {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) throw new Problem(415, 'Wrong format.');
  const raw = await request.text();
  if (raw.length > 60_000) throw new Problem(413, 'That is too long.');
  try { const body = JSON.parse(raw); if (body && typeof body === 'object' && !Array.isArray(body)) return body; } catch { /* falls through */ }
  throw new Problem(400, 'Wrong format.');
}
/** Allows `max` tries per person in `minutes`. */
async function limit(db: Database, request: Request, what: string, max: number, minutes: number) {
  const now = Date.now(), who = `${what}:${await hash(`${what}|${today()}|${request.headers.get('CF-Connecting-IP') ?? ''}`)}`;
  const row = await db.prepare('SELECT COUNT(*) AS n FROM tries WHERE who = ? AND at > ?').bind(who, now - minutes * 60_000).first();
  if (row!.n >= max) throw new Problem(429, 'Too many tries. Please wait a while, or message us on WhatsApp.');
  await db.batch([db.prepare('INSERT INTO tries (who, at) VALUES (?, ?)').bind(who, now), db.prepare('DELETE FROM tries WHERE at < ?').bind(now - 86_400_000)]);
}
const log = (db: Database, id: number, what: string) => db.prepare('INSERT INTO events (order_id, at, what) VALUES (?, ?, ?)').bind(id, stamp(), what);

/** Public product reviews: open to everyone, moderated before display. */
const productSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
async function publicProductReviews(db: Database, request: Request) {
  const product = text(new URL(request.url).searchParams.get('product'), 80);
  if (!productSlug.test(product)) throw new Problem(400, 'Choose a cake.');
  const rows = await db.prepare('SELECT name, stars, text, photos, created FROM product_reviews WHERE product = ? AND shown = 1 ORDER BY id DESC LIMIT 60').bind(product).all();
  return reply({ reviews: rows.results.map((r) => ({ ...r, photos: JSON.parse(r.photos) })) }, 200, { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=300' });
}
async function submitProductReview(db: Database, request: Request, tell: Tell) {
  const body = await readBody(request), product = text(body.product, 80), name = text(body.name, 60), comment = text(body.text, 800), stars = Number(body.stars);
  if (!productSlug.test(product)) throw new Problem(400, 'Choose a cake.');
  if (!name) throw new Problem(400, 'Write your name.');
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new Problem(400, 'Choose a rating from 1 to 5.');
  if (!Array.isArray(body.photos) || body.photos.length > 3 || !body.photos.every((x) => /^[0-9a-f]{32}$/.test(String(x)))) throw new Problem(400, 'Choose up to three valid photos.');
  await limit(db, request, 'product-review', 5, 60);
  await db.prepare('INSERT INTO product_reviews (product, name, stars, text, photos, shown, created) VALUES (?, ?, ?, ?, ?, 0, ?)').bind(product, name, stars, comment, JSON.stringify(body.photos), stamp()).run();
  tell(`${name} reviewed a cake`, `${name} ने केक का रिव्यू लिखा`);
  return reply({ ok: true }, 201);
}
async function productReviewPhoto(db: Database, request: Request) {
  await limit(db, request, 'product-review-photo', 10, 60);
  const id = await storePhoto(db, request, 600_000);
  return reply({ id }, 201);
}

/* ---------- What visitors use ---------- */

async function site(db: Database) {
  const [all, items, reviews] = await Promise.all([settings(db),
    db.prepare('SELECT id, kind, category, name, name_hi, about, about_hi, price, unit, photo, home, hidden FROM items ORDER BY created DESC').all(),
    db.prepare('SELECT name, stars, text, substr(created, 1, 7) AS month FROM reviews WHERE shown = 1 ORDER BY id DESC LIMIT 12').all()]);
  return reply({ ...Object.fromEntries(openSettings.filter((k) => k in all).map((k) => [k, all[k]])), coupons: ((all.coupons ?? []) as Coupon[]).some((c) => isLive(c, today())), items: items.results.map((i) => (i.hidden ? { id: i.id, kind: i.kind, hidden: 1 } : i)), reviews: reviews.results }, 200, { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=600' });
}

const detailKeys = ['occasion', 'shape', 'tiers', 'colour', 'flavour', 'name', 'size', 'idea', 'photo', 'handover', 'what', 'time', 'address', 'spot'];
function readDetails(v: unknown): string {
  const from = (v && typeof v === 'object' ? v : {}) as Body, out: Record<string, string> = {};
  for (const key of detailKeys) { const t = text(from[key], key === 'what' ? 2000 : key === 'idea' ? 500 : key === 'address' ? 200 : 80); if (t) out[key] = t; }
  // The distance and charge are worked out here, never taken from the phone. A cake that is collected needs no address.
  const spot = out.handover === 'Delivery' ? spotOf(out.spot) : '', trip = tripTo(spot);
  delete out.spot; if (out.handover !== 'Delivery') delete out.address;
  if (trip) Object.assign(out, { spot, km: String(trip.km), ...(trip.fee && { fee: String(trip.fee) }) });
  return JSON.stringify(out);
}
async function addOrder(db: Database, body: Body, source: string, extra: { price?: number | null; advance?: number; note?: string; cart?: Record<string, string> } = {}) {
  const hi = body.lang === 'hi', name = text(body.customer, 60), phone = cleanPhone(text(body.phone, 30)), due = text(body.due, 10);
  if (!name) throw new Problem(400, hi ? 'अपना नाम लिखें।' : 'Write your name.');
  if (!phone) throw new Problem(400, hi ? '10 अंकों का मोबाइल नंबर लिखें।' : 'Write a 10-digit mobile number.');
  if (!isDate(due)) throw new Problem(400, hi ? 'तारीख़ चुनें।' : 'Choose a date.');
  const now = stamp(), token = random();
  // A returning customer keeps one record. The name already saved is kept, and never shown back, so typing someone's number reveals nothing.
  const customer = await db.prepare('INSERT INTO customers (phone, name, created) VALUES (?, ?, ?) ON CONFLICT(phone) DO UPDATE SET phone = excluded.phone RETURNING id').bind(phone, name, now).first();
  const price = extra.price ?? null;
  const order = await db.prepare('INSERT INTO orders (token, customer, name, source, status, due, details, lang, price, advance, private_note, remind, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(token, customer!.id, name, source, price ? 'quoted' : 'new', due, JSON.stringify({ ...JSON.parse(readDetails(body.details)), ...extra.cart }), hi ? 'hi' : 'en', price, extra.advance ?? 0, extra.note ?? '', flag(body.remind), now, now).first();
  await log(db, order!.id, 'new').run();
  return { id: order!.id as number, no: orderNo(order!.id), token };
}
/** Stops a date that has passed, is over a year away, or that the owner has closed. */
async function checkDay(db: Database, due: string, hi: boolean) {
  const now = today();
  if (!isDate(due) || due < now || due > `${Number(now.slice(0, 4)) + 1}${now.slice(4)}`) throw new Problem(400, hi ? 'दूसरी तारीख़ चुनें।' : 'Choose another date.');
  const all = await settings(db);
  if (isDayOff(due, all)) throw new Problem(400, hi ? 'उस दिन बेकरी बंद है। दूसरी तारीख़ चुनें।' : 'The bakery is closed that day. Choose another date.');
  if (all.fullDates?.includes(due)) throw new Problem(400, hi ? 'उस दिन की सारी बुकिंग हो चुकी है। दूसरी तारीख़ चुनें।' : 'We are fully booked that day. Choose another date.');
}
/** A code that works for this cart today. Without a phone number, whether this customer has used it before is checked later, with the order. */
async function findCoupon(all: Row, db: Database, raw: unknown, sum: number, hi: boolean, phone = ''): Promise<Coupon | null> {
  const code = cleanCode(text(raw, 30));
  if (!code) return null;
  const c = ((all.coupons ?? []) as Coupon[]).find((x) => x.code === code);
  if (!c || !isLive(c, today())) throw new Problem(409, hi ? 'यह कूपन कोड नहीं चल रहा। कोड जाँचें या हटा दें।' : 'This coupon code does not work. Check it, or remove it.');
  if (sum < c.min) throw new Problem(409, hi ? `यह कूपन ${rupees(c.min)} या उससे बड़े ऑर्डर पर चलता है।` : `This coupon works on orders of ${rupees(c.min)} or more.`);
  if (c.once && phone && await db.prepare("SELECT 1 AS n FROM orders o JOIN customers c ON c.id = o.customer WHERE c.phone = ? AND o.status != 'cancelled' AND json_extract(o.details, '$.coupon') = ? LIMIT 1").bind(phone, code).first()) throw new Problem(409, hi ? 'आप यह कूपन पहले इस्तेमाल कर चुके हैं। इसे हटाकर ऑर्डर करें।' : 'You have already used this coupon. Remove it to place the order.');
  return c;
}
async function tryCoupon(db: Database, request: Request) {
  const body = await readBody(request), hi = body.lang === 'hi', all = await settings(db), cart = cartOrder(text(body.what, 2000), priced(all.cakePrices));
  await limit(db, request, 'coupon', 20, 60);
  const c = cart && await findCoupon(all, db, body.code, cart.total, hi);
  if (!c) throw new Problem(400, hi ? 'कूपन कोड लिखें।' : 'Write the coupon code.');
  return reply({ code: c.code, kind: c.kind, value: c.value, min: c.min });
}
/** Adds up a cart at today's prices. The total is kept with the order, so a later price change never alters what the customer agreed to. */
async function checkCart(db: Database, body: Body, hi: boolean): Promise<Record<string, string>> {
  const details = (body.details ?? {}) as Body, all = await settings(db), cart = cartOrder(text(details.what, 2000), priced(all.cakePrices));
  if (!cart) return {};
  const off = cart.items.find((x) => all.cakesOff?.includes(x.cupcakes ?? x.flavour)), name = off && (cupcakesOf(off.cupcakes ?? '') ?? flavourOf(off.flavour)!);
  if (name) throw new Problem(409, hi ? `${name.nameHi} अभी उपलब्ध नहीं है। उसे कार्ट से हटाकर दूसरा फ़्लेवर चुनें।` : `${name.name} ${name.name.endsWith('cupcakes') ? 'are' : 'is'} not available right now. Remove it from your cart and choose another flavour.`);
  if (!cart.same) throw new Problem(409, hi ? 'हमारी क़ीमतें अभी बदली हैं। कार्ट में नई क़ीमत देखकर फिर ऑर्डर करें।' : 'Our prices have just changed. Check the new total in your cart, then order again.');
  const c = await findCoupon(all, db, details.coupon, cart.total, hi, cleanPhone(text(body.phone, 30))), less = c ? couponOff(c, cart.total) : 0;
  const fee = Number(JSON.parse(readDetails(details)).fee ?? 0);
  return { total: String(cart.total - less + fee), ...(c && { coupon: c.code, off: String(less) }) };
}
async function placeOrder(db: Database, request: Request, tell: Tell) {
  const body = await readBody(request);
  if (text(body.website, 50)) return reply({ no: 'DD-1000', token: random() }); // Only robots fill this hidden box.
  const due = text(body.due, 10);
  if (due) await checkDay(db, due, body.lang === 'hi');
  const bill = await checkCart(db, body, body.lang === 'hi');
  await limit(db, request, 'order', 6, 60);
  const { no, token } = await addOrder(db, body, 'website', { cart: bill });
  const name = text(body.customer, 60), day = `${due.slice(8)}/${due.slice(5, 7)}`;
  const rush = due === today();
  tell(`${rush ? 'NEEDED TODAY: order' : 'New order'} ${no}: ${name}, for ${rush ? 'today. Can you make it?' : day}`, rush ? `आज ही चाहिए: ऑर्डर ${no}: ${name}। बन पाएगा?` : `नया ऑर्डर ${no}: ${name}, ${day} के लिए`);
  return reply({ no, token }, 201);
}
async function findOrder(db: Database, request: Request): Promise<Row> {
  const token = request.headers.get('X-Order') ?? '';
  const order = /^[0-9a-f]{32}$/.test(token) ? await db.prepare('SELECT * FROM orders WHERE token = ?').bind(token).first() : null;
  if (!order) throw new Problem(404, 'Order not found.');
  return order;
}
async function showOrder(db: Database, request: Request) {
  const o = await findOrder(db, request);
  const [events, review, all] = await Promise.all([db.prepare('SELECT at, what FROM events WHERE order_id = ? ORDER BY id').bind(o.id).all(), db.prepare('SELECT stars FROM reviews WHERE order_id = ?').bind(o.id).first(), settings(db)]);
  // The link may be passed on, so the address and the place on the map stay with the bakery.
  const { address: _address, spot: _spot, ...details } = JSON.parse(o.details);
  return reply({ no: orderNo(o.id), name: o.name, status: o.status, due: o.due, details, price: o.price, advance: o.advance, paid: o.paid, claim: o.claim, note: o.note, pics: JSON.parse(o.pics), cake: o.cake, wish: o.wish ? JSON.parse(o.wish) : null, offer: o.offer ? JSON.parse(o.offer) : null,
    events: events.results.filter((e) => isStatus(e.what)), reviewed: Boolean(review), upi: all.upi ?? '', payee: all.payee || 'Dessert Delights' });
}
/** Photos the customer wants copied, kept with the order. Three at most. */
async function orderPhoto(db: Database, request: Request, tell: Tell) {
  const o = await findOrder(db, request);
  if (!canMove(o.status)) throw new Problem(409, 'This order is already being made. Please message us.');
  if (JSON.parse(o.pics).length >= 3) throw new Problem(409, 'Three photos is the most.');
  await limit(db, request, 'photo', 12, 60);
  const id = await storePhoto(db, request, 600_000);
  await db.prepare("UPDATE orders SET pics = json_insert(pics, '$[#]', ?), updated = ? WHERE id = ? AND json_array_length(pics) < 3").bind(id, stamp(), o.id).run();
  // Photos that come with a new order are part of that alert already.
  if (Date.now() - Date.parse(o.created) > 600_000) tell(`${o.name} added a photo to ${orderNo(o.id)}`, `${o.name} ने ${orderNo(o.id)} में फ़ोटो जोड़ी`);
  return showOrder(db, request);
}
type Tell = (en: string, hi: string) => void;
/** The customer agrees to the price, says they have paid, or leaves a review. */
async function customerSays(db: Database, request: Request, what: string, tell: Tell) {
  const body = await readBody(request), o = await findOrder(db, request), now = stamp();
  await limit(db, request, 'say', 20, 60);
  if (what === 'accept') {
    if (o.status !== 'quoted') throw new Problem(409, 'This order has moved on. Open the page again.');
    if (o.advance > o.paid) throw new Problem(409, 'Please pay the advance to book this order.');
    await db.batch([db.prepare("UPDATE orders SET status = 'confirmed', updated = ? WHERE id = ? AND status = 'quoted'").bind(now, o.id), log(db, o.id, 'confirmed')]);
    tell(`${o.name} agreed to the price of ${orderNo(o.id)}`, `${o.name} ने ${orderNo(o.id)} की क़ीमत मान ली`);
  } else if (what === 'paid') {
    if (!o.price || ['new', 'cancelled'].includes(o.status)) throw new Problem(409, 'There is nothing to pay yet.');
    const ref = text(body.ref, 40);
    // Only a claim. The order counts as paid once the owner has seen the money.
    await db.batch([db.prepare('UPDATE orders SET claim = ?, updated = ? WHERE id = ?').bind(ref || 'yes', now, o.id), log(db, o.id, `claim ${ref}`)]);
    tell(`${o.name} says they paid for ${orderNo(o.id)}. Please check.`, `${o.name} ने ${orderNo(o.id)} का भुगतान बताया है। कृपया जाँचें।`);
  } else if (what === 'change') {
    const hi = o.lang === 'hi', wish: Wish = { due: text(body.due, 10), time: /^\d\d:\d\d$/.test(String(body.time)) ? String(body.time) : '', note: text(body.note, 300) };
    if (!canMove(o.status)) throw new Problem(409, hi ? 'यह ऑर्डर बनना शुरू हो चुका है। हमें WhatsApp करें।' : 'This order is already being made. Please message us.');
    if (wish.due !== o.due) await checkDay(db, wish.due, hi);
    else if (!wish.note && wish.time === (JSON.parse(o.details).time ?? '')) throw new Problem(400, hi ? 'बताएँ क्या बदलना है।' : 'Tell us what to change.');
    // Only a request. Nothing moves until the owner agrees.
    await db.batch([db.prepare('UPDATE orders SET wish = ?, updated = ? WHERE id = ?').bind(JSON.stringify(wish), now, o.id), log(db, o.id, `asked for ${wish.due} ${wish.time}`)]);
    tell(`${o.name} wants to change ${orderNo(o.id)}`, `${o.name} ${orderNo(o.id)} में बदलाव चाहते हैं`);
  } else if (what === 'like') {
    const offer: Offer | null = o.offer ? JSON.parse(o.offer) : null, pic = text(body.pic, 32);
    if (!offer?.pics.includes(pic)) throw new Problem(409, o.lang === 'hi' ? 'यह फ़ोटो बदल गई है। पेज फिर खोलें।' : 'This picture has changed. Open the page again.');
    // Tapping twice is fine, and sends only one alert.
    if (offer.liked !== pic) {
      await db.batch([db.prepare('UPDATE orders SET offer = ?, updated = ? WHERE id = ?').bind(JSON.stringify({ ...offer, liked: pic }), now, o.id), log(db, o.id, `liked picture ${offer.pics.indexOf(pic) + 1}`)]);
      tell(`${o.name} likes your picture for ${orderNo(o.id)}`, `${o.name} को ${orderNo(o.id)} के लिए आपकी फ़ोटो पसंद आई`);
    }
  } else {
    if (o.status !== 'done') throw new Problem(409, 'You can review after you receive the order.');
    const stars = Number(body.stars), words = text(body.text, 600);
    if (!(Number.isInteger(stars) && stars >= 1 && stars <= 5)) throw new Problem(400, 'Choose the stars.');
    await db.prepare('INSERT INTO reviews (order_id, name, stars, text, created) VALUES (?, ?, ?, ?, ?) ON CONFLICT(order_id) DO UPDATE SET stars = excluded.stars, text = excluded.text, shown = 0').bind(o.id, text(body.name, 40) || o.name, stars, words, now).run();
    tell(`${o.name} wrote a review`, `${o.name} ने रिव्यू लिखा`);
  }
  return showOrder(db, request);
}
async function photo(db: Database, id: string) {
  const row = /^[0-9a-f]{32}$/.test(id) ? await db.prepare('SELECT type, data FROM photos WHERE id = ?').bind(id).first() : null;
  if (!row) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(row.data), { headers: { 'Content-Type': row.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" } });
}

/* ---------- The owner's page ---------- */

const cookieName = '__Host-dd';
const cookie = (value: string, seconds: number) => `${cookieName}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`;
const sessionOf = (request: Request) => (request.headers.get('Cookie') ?? '').match(/(?:^|;\s*)__Host-dd=([0-9a-f]{64})(?:;|$)/)?.[1] ?? '';

async function login(env: Env, request: Request) {
  const body = await readBody(request);
  if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 12) throw new Problem(503, 'The owner password has not been set up yet.');
  await limit(env.DB, request, 'login', 8, 30);
  // Comparing scrambled values gives nothing away through timing.
  if (await hash(text(body.key, 200)) !== await hash(env.ADMIN_KEY.trim())) throw new Problem(401, 'That password is not right.');
  const token = random(32), days = 180, now = Date.now();
  await env.DB.batch([env.DB.prepare('INSERT INTO sessions (hash, created, expires) VALUES (?, ?, ?)').bind(await hash(token + env.ADMIN_KEY), stamp(), new Date(now + days * 86_400_000).toISOString()), env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(stamp())]);
  return reply({ ok: true }, 200, { 'Set-Cookie': cookie(token, days * 86_400) });
}
/** Sessions are tied to the password, so changing the password signs every phone out. */
async function mustBeOwner(env: Env, request: Request) {
  const token = sessionOf(request);
  const row = token && env.ADMIN_KEY && await env.DB.prepare('SELECT 1 AS ok FROM sessions WHERE hash = ? AND expires > ?').bind(await hash(token + env.ADMIN_KEY), stamp()).first();
  if (!row) throw new Problem(401, 'Please sign in.');
}
async function everything(db: Database) {
  const year = today(Date.now() - 400 * 86_400_000), [orders, customers, items, reviews, productReviews, all, money, months, stock, repeats] = await Promise.all([
    // Open orders always come; finished ones go back a little over a year, for reminders.
    db.prepare("SELECT o.*, c.phone FROM orders o JOIN customers c ON c.id = o.customer WHERE o.status NOT IN ('done', 'cancelled') OR o.due > ? ORDER BY o.due, o.id LIMIT 2000").bind(year).all(),
    db.prepare("SELECT c.*, COUNT(o.id) AS orders, SUM(o.paid) AS spent, MAX(o.due) AS last FROM customers c LEFT JOIN orders o ON o.customer = c.id AND o.status != 'cancelled' GROUP BY c.id ORDER BY c.id DESC LIMIT 2000").all(),
    db.prepare('SELECT * FROM items ORDER BY created DESC').all(), db.prepare('SELECT * FROM reviews ORDER BY id DESC LIMIT 200').all(), db.prepare('SELECT * FROM product_reviews ORDER BY id DESC LIMIT 300').all(), settings(db),
    db.prepare('SELECT id, day, kind, amount, about, note, order_id, stock_id, qty FROM money WHERE day > ? ORDER BY day DESC, id DESC LIMIT 5000').bind(year).all(),
    db.prepare("SELECT substr(day, 1, 7) AS month, SUM(CASE WHEN kind != 'spend' THEN amount ELSE 0 END) AS came, SUM(CASE WHEN kind = 'spend' THEN amount ELSE 0 END) AS spent FROM money GROUP BY 1 ORDER BY 1 DESC").all(),
    db.prepare('SELECT id, name, unit, qty, low, uses, flavours FROM stock ORDER BY name COLLATE NOCASE').all(), db.prepare('SELECT id, name, about, amount, day FROM repeats ORDER BY day, id').all()]);
  return reply({ today: today(), orders: orders.results.map((o) => ({ ...o, details: JSON.parse(o.details), pics: JSON.parse(o.pics), wish: o.wish ? JSON.parse(o.wish) : null, offer: o.offer ? JSON.parse(o.offer) : null })), customers: customers.results, items: items.results, reviews: reviews.results, productReviews: productReviews.results.map((r) => ({ ...r, photos: JSON.parse(r.photos) })), settings: all, money: money.results, months: months.results, stock: stock.results.map((s) => ({ ...s, flavours: JSON.parse(s.flavours) })), repeats: repeats.results });
}
async function changeOrder(db: Database, body: Body) {
  const o = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(Number(body.id)).first();
  if (!o) throw new Problem(404, 'Order not found.');
  const next = { ...o } as Row, notes: string[] = [];
  if ('price' in body) next.price = money(body.price);
  if ('advance' in body) next.advance = money(body.advance) ?? 0;
  if ('note' in body) next.note = text(body.note, 400);
  if ('private_note' in body) next.private_note = text(body.private_note, 400);
  if ('due' in body) { next.due = text(body.due, 10); if (!isDate(next.due)) throw new Problem(400, 'Choose a date.'); }
  if ('time' in body) next.details = JSON.stringify({ ...JSON.parse(o.details), time: text(body.time, 5) || undefined });
  if ('received' in body) { const got = money(body.received) ?? 0; next.paid += got; next.claim = ''; notes.push(`paid ${rupees(got)}`); }
  if ('paid' in body) { next.paid = money(body.paid) ?? 0; next.claim = ''; notes.push(`paid total ${rupees(next.paid)}`); }
  if ('claim' in body) next.claim = '';
  if ('cost' in body) next.cost = money(body.cost);
  if ('cake' in body) { next.cake = text(body.cake, 32); if (next.cake && !/^[0-9a-f]{32}$/.test(next.cake)) throw new Problem(400, 'Choose the photo again.'); }
  if ('offer' in body) {
    const now: Offer | null = o.offer ? JSON.parse(o.offer) : null, asked = (body.offer ?? {}) as Partial<Offer>, pics = Array.isArray(asked.pics) ? asked.pics.map(String) : [];
    if (pics.length > 3) throw new Problem(400, 'Three pictures is the most.');
    if (pics.some((p) => !/^[0-9a-f]{32}$/.test(p))) throw new Problem(400, 'Choose the photo again.');
    next.offer = pics.length ? JSON.stringify({ pics, words: text(asked.words, 300), liked: now && pics.includes(now.liked) ? now.liked : '' }) : '';
    if (pics.length > (now?.pics.length ?? 0)) notes.push('picture sent');
  }
  if ('wish' in body && o.wish) {
    const wish: Wish = JSON.parse(o.wish), yes = body.wish === 'yes';
    if (yes) { next.due = wish.due; if (wish.time) next.details = JSON.stringify({ ...JSON.parse(next.details), time: wish.time }); }
    next.wish = JSON.stringify({ ...wish, answer: yes ? 'yes' : 'no' }); notes.push(yes ? `moved to ${wish.due}` : 'change declined');
  }
  if (next.price !== null && next.advance > next.price) throw new Problem(400, 'The advance is more than the price.');
  if ('status' in body) { if (!isStatus(body.status)) throw new Problem(400, 'Unknown step.'); next.status = body.status; }
  // Enough money has come, so the order is booked. She does not have to confirm it as well.
  else if (('received' in body || 'paid' in body) && next.status === 'quoted' && next.paid > 0 && next.paid >= next.advance) next.status = 'confirmed';
  if (next.status === 'quoted' && !next.price) throw new Problem(400, 'Write the price first.');
  if (next.status !== o.status) notes.push(next.status);
  await db.batch([db.prepare('UPDATE orders SET price = ?, advance = ?, note = ?, private_note = ?, details = ?, due = ?, paid = ?, claim = ?, status = ?, cost = ?, cake = ?, wish = ?, offer = ?, updated = ? WHERE id = ?')
    .bind(next.price, next.advance, next.note, next.private_note, next.details, next.due, next.paid, next.claim, next.status, next.cost, next.cake, next.wish, next.offer, stamp(), o.id),
    // The money book always adds up to what the order says was paid, and the difference belongs to today.
    ...(next.paid !== o.paid ? [db.prepare("INSERT INTO money (day, kind, amount, order_id, created) SELECT ?1, 'order', ?2 - COALESCE(SUM(amount), 0), ?3, ?4 FROM money WHERE order_id = ?3 HAVING ?2 != COALESCE(SUM(amount), 0)").bind(today(), next.paid, o.id, stamp())] : []),
    ...notes.map((n) => log(db, o.id, n))]);
}
const someDay = (v: unknown) => { const day = text(v, 10); if (!isDate(day) || day < '2015-01-01') throw new Problem(400, 'Choose a date.'); if (day > today()) throw new Problem(400, 'That day has not come yet.'); return day; };
const quantity = (v: unknown) => { const n = tidy(Number(v)); if (v === '' || v === null || v === undefined || !Number.isFinite(n) || n < 0 || n > 100_000) throw new Problem(400, 'Write how much as a number.'); return n; };
/** Spending, or something sold without an order. For an order's payment only the day can change: the amount lives on the order. */
async function saveMoney(db: Database, body: Body) {
  const id = Number(body.id) || 0, old = id ? await db.prepare('SELECT * FROM money WHERE id = ?').bind(id).first() : null, day = someDay(body.day);
  if (id && !old) throw new Problem(404, 'Not found.');
  if (old && (old.kind === 'order' || old.amount < 0)) { await db.prepare('UPDATE money SET day = ? WHERE id = ?').bind(day, id).run(); return; }
  const kind = old?.kind ?? (body.kind === 'sale' ? 'sale' : 'spend'), amount = money(body.amount), about = text(body.about, 60), note = text(body.note, 200);
  if (!amount) throw new Problem(400, 'Write the amount.');
  if (kind === 'spend' && !spendKinds.some(([k]) => k === about)) throw new Problem(400, 'Choose what it was for.');
  if (old) { await db.prepare('UPDATE money SET day = ?, amount = ?, about = ?, note = ? WHERE id = ?').bind(day, amount, about, note, id).run(); return; }
  const stock = kind === 'spend' ? Number(body.stock) || 0 : 0, qty = stock ? quantity(body.qty) : null;
  if (stock && !qty) throw new Problem(400, 'Write how much you bought.');
  if (stock && !await db.prepare('SELECT 1 AS ok FROM stock WHERE id = ?').bind(stock).first()) throw new Problem(404, 'Not found.');
  await db.batch([db.prepare('INSERT INTO money (day, kind, amount, about, note, stock_id, qty, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(day, kind, amount, about, note, stock || null, qty, stamp()),
    ...(stock ? [db.prepare('UPDATE stock SET qty = ROUND(qty + ?, 3), updated = ? WHERE id = ?').bind(qty, stamp(), stock)] : [])]);
}
/** Money given back. It is its own line on its own day. What the customer owed before stays the same, so nobody is asked to pay a refund again. */
async function refund(db: Database, body: Body) {
  const amount = money(body.amount), day = someDay(body.day);
  if (!amount) throw new Problem(400, 'Write the amount.');
  if (body.sale) {
    const s = await db.prepare("SELECT * FROM money WHERE id = ? AND kind = 'sale' AND amount > 0").bind(Number(body.sale)).first();
    if (!s) throw new Problem(404, 'Not found.');
    if (amount > s.amount) throw new Problem(400, 'That is more than what came in.');
    await db.prepare("INSERT INTO money (day, kind, amount, about, created) VALUES (?, 'sale', ?, ?, ?)").bind(day, -amount, s.about, stamp()).run(); return;
  }
  const o = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(Number(body.order)).first();
  if (!o) throw new Problem(404, 'Order not found.');
  if (amount > o.paid) throw new Problem(400, 'That is more than what came in.');
  const extra = Math.max(0, o.paid - (o.price ?? 0)), price = o.status === 'cancelled' || o.price === null ? o.price : o.price - Math.max(0, amount - extra);
  await db.batch([db.prepare('UPDATE orders SET paid = paid - ?1, price = ?2, advance = MIN(advance, COALESCE(?2, advance)), updated = ?3 WHERE id = ?4').bind(amount, price, stamp(), o.id),
    // qty remembers how much the price came down, so taking the refund out puts it back.
    db.prepare("INSERT INTO money (day, kind, amount, order_id, qty, created) VALUES (?, 'order', ?, ?, ?, ?)").bind(day, -amount, o.id, (o.price ?? 0) - (price ?? 0), stamp()), log(db, o.id, `refund ${rupees(amount)}`)]);
}
/** Taking out a wrong entry also takes it off the order, or takes what it added back out of the stock. */
const deleteMoney = (db: Database, id: number) => db.batch([
  db.prepare("INSERT INTO events (order_id, at, what) SELECT order_id, ?, 'payment entry deleted' FROM money WHERE id = ? AND kind = 'order'").bind(stamp(), id),
  db.prepare("UPDATE orders SET paid = MAX(0, paid - (SELECT amount FROM money WHERE id = ?1)), price = price + (SELECT COALESCE(qty, 0) FROM money WHERE id = ?1), updated = ?2 WHERE id = (SELECT order_id FROM money WHERE id = ?1 AND kind = 'order')").bind(id, stamp()),
  db.prepare("UPDATE stock SET qty = MAX(0, ROUND(qty - (SELECT qty FROM money WHERE id = ?1), 3)) WHERE id = (SELECT stock_id FROM money WHERE id = ?1 AND kind = 'spend' AND qty IS NOT NULL)").bind(id),
  db.prepare("DELETE FROM money WHERE id = ?").bind(id)]);
const monthAfter = (m: string, n: number) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 + n, 1)).toISOString().slice(0, 7);
/** Writes each monthly cost into the money book once its day has come. Safe to run any number of times. */
async function writeRepeats(db: Database) {
  const now = today(), { results } = await db.prepare('SELECT * FROM repeats WHERE last < ?').bind(now.slice(0, 7)).all();
  for (const r of results) for (let m = monthAfter(r.last, 1); m <= now.slice(0, 7); m = monthAfter(m, 1)) {
    const end = new Date(Date.parse(`${monthAfter(m, 1)}-01T00:00Z`) - 86_400_000).getUTCDate(), day = `${m}-${String(Math.min(r.day, end)).padStart(2, '0')}`;
    if (day > now) break;
    await db.batch([db.prepare("INSERT INTO money (day, kind, amount, about, note, created) SELECT ?1, 'spend', amount, about, name, ?2 FROM repeats WHERE id = ?3 AND last < ?4").bind(day, stamp(), r.id, m), db.prepare('UPDATE repeats SET last = ?1 WHERE id = ?2 AND last < ?1').bind(m, r.id)]);
  }
}
async function saveRepeat(db: Database, body: Body) {
  const id = Number(body.id) || 0, name = text(body.name, 60), about = text(body.about, 60), amount = money(body.amount), day = Number(body.day), month = today().slice(0, 7);
  if (!name) throw new Problem(400, 'Write a name.');
  if (!amount) throw new Problem(400, 'Write the amount.');
  if (!spendKinds.some(([k]) => k === about)) throw new Problem(400, 'Choose what it was for.');
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new Problem(400, 'Write a day from 1 to 31.');
  await (id ? db.prepare('UPDATE repeats SET name = ?, about = ?, amount = ?, day = ? WHERE id = ?').bind(name, about, amount, day, id) : db.prepare('INSERT INTO repeats (name, about, amount, day, last) VALUES (?, ?, ?, ?, ?)').bind(name, about, amount, day, body.thisMonth ? monthAfter(month, -1) : month)).run();
  await writeRepeats(db);
}
async function saveStock(db: Database, body: Body) {
  const id = Number(body.id) || 0, name = text(body.name, 60), unit = text(body.unit, 12), qty = quantity(body.qty), low = quantity(body.low), uses = quantity(body.uses ?? 0), flavours = JSON.stringify((Array.isArray(body.flavours) ? body.flavours : []).slice(0, 60).map((f) => text(f, 40)).filter(Boolean));
  if (!name) throw new Problem(400, 'Write a name.');
  if (!units.some(([u]) => u === unit)) throw new Problem(400, 'Choose kg, pieces or another measure.');
  if (await db.prepare('SELECT 1 AS ok FROM stock WHERE name = ? COLLATE NOCASE AND id != ?').bind(name, id).first()) throw new Problem(409, 'This is already in your stock.');
  await (id ? db.prepare('UPDATE stock SET name = ?, unit = ?, qty = ?, low = ?, uses = ?, flavours = ?, updated = ? WHERE id = ?').bind(name, unit, qty, low, uses, flavours, stamp(), id) : db.prepare('INSERT INTO stock (name, unit, qty, low, uses, flavours, updated) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(name, unit, qty, low, uses, flavours, stamp())).run();
}
/** The whole money book as a sheet that Excel and Google Sheets open. */
async function moneySheet(db: Database) {
  const { results } = await db.prepare('SELECT m.*, o.name AS who FROM money m LEFT JOIN orders o ON o.id = m.order_id ORDER BY m.day, m.id').all();
  // A leading ' stops a sheet from running a customer's text as a formula.
  const cell = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; };
  const rows = results.map((m) => [m.day, m.kind === 'spend' ? '' : m.amount, m.kind === 'spend' ? m.amount : '', cell(m.kind === 'order' ? `Order ${orderNo(m.order_id)}` : m.kind === 'sale' ? 'Sale' : spendKinds.find(([k]) => k === m.about)?.[1]), cell([m.kind === 'sale' && m.about, m.who, m.note].filter(Boolean).join(', '))].join(','));
  return new Response(`\ufeff${['Date,Came in,Spent,For,Details', ...rows].join('\r\n')}\r\n`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': `attachment; filename="dessert-delights-money-${today()}.csv"` } });
}
async function saveItem(db: Database, body: Body) {
  const id = text(body.id, 60) || random(8), kind = body.kind === 'menu' ? 'menu' : 'cake', name = text(body.name, 80);
  if (!/^[a-z0-9-]+$/.test(id)) throw new Problem(400, 'Wrong name.');
  if (!name) throw new Problem(400, 'Write a name.');
  const values = [kind, text(body.category, 40), name, text(body.name_hi, 80), text(body.about, 400), text(body.about_hi, 400), money(body.price), text(body.unit, 40), text(body.photo, 32), flag(body.home), Math.min(2, Math.max(0, Math.trunc(Number(body.hidden)) || 0))];
  await db.prepare(`INSERT INTO items (id, kind, category, name, name_hi, about, about_hi, price, unit, photo, home, hidden, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, category = excluded.category, name = excluded.name, name_hi = excluded.name_hi, about = excluded.about, about_hi = excluded.about_hi, price = excluded.price, unit = excluded.unit, photo = excluded.photo, home = excluded.home, hidden = excluded.hidden`).bind(id, ...values, stamp()).run();
}
async function storePhoto(db: Database, request: Request, most: number): Promise<string> {
  if (Number(request.headers.get('Content-Length')) > most) throw new Problem(413, 'That photo is too large.');
  const data = new Uint8Array(await request.arrayBuffer());
  const type = data[0] === 0xff && data[1] === 0xd8 ? 'image/jpeg' : data[0] === 0x89 && data[1] === 0x50 ? 'image/png' : data[0] === 0x52 && data[8] === 0x57 ? 'image/webp' : '';
  if (!type) throw new Problem(415, 'That file is not a photo.');
  if (data.length > most) throw new Problem(413, 'That photo is too large.');
  const id = random();
  await db.prepare('INSERT INTO photos (id, type, data, created) VALUES (?, ?, ?, ?)').bind(id, type, data.buffer, stamp()).run();
  return id;
}
async function saveSettings(db: Database, body: Body) {
  const changes = Object.entries(body);
  for (const [key, value] of changes) {
    if (!allSettings.includes(key)) throw new Problem(400, 'Unknown setting.');
    if (key === 'upi' && value !== '' && !/^[\w.-]{2,}@[a-z][\w.-]+$/i.test(String(value))) throw new Problem(400, 'That UPI ID does not look right. It looks like name@bank.');
    if (key === 'perKg' && !(Number.isInteger(value) && (value as number) >= 4 && (value as number) <= 20)) throw new Problem(400, 'Write a number from 4 to 20.');
    if (key === 'festival' && !(value === 'auto' || value === 'off' || (value && typeof value === 'object' && /^[a-z]{2,20}$/.test(String((value as Body).id)) && isDate(String((value as Body).until))))) throw new Problem(400, 'Choose a festival and a last day.');
    if (key === 'stories' && !(Array.isArray(value) && value.length <= 6 && value.every((x) => x && [x.before, x.after].every((id) => /^[0-9a-f]{32}$/.test(String(id))) && text(x.title, 80)))) throw new Problem(400, 'Add both photos and a name.');
    if (key === 'daysOff' && !(Array.isArray(value) && value.length <= 6 && value.every((d) => Number.isInteger(d) && d >= 0 && d <= 6))) throw new Problem(400, 'Keep at least one day open.');
    if (key === 'cakePrices' && !(value && typeof value === 'object' && !Array.isArray(value) && Object.entries(value).every(([name, p]) => soldNames().includes(name) && Array.isArray(p) && (cupcakeBoxes.some((c) => c.name === name) ? p.length === 1 : p.length === 3 || p.length === 4) && p.every((n) => Number.isInteger(n) && n >= 50 && n <= 50_000)))) throw new Problem(400, 'Write every price, from ₹50 to ₹50,000.');
    if (key === 'cakeAbout' && !(value && typeof value === 'object' && !Array.isArray(value) && Object.entries(value).every(([name, w]) => cakeCatalogue.some((c) => c.name === name) && w && text(w.line, 80) && text(w.about, 400) && [w.line, w.lineHi, w.about, w.aboutHi].every((x, i) => typeof x === 'string' && x.length <= (i < 2 ? 80 : 400))))) throw new Problem(400, 'Write the short line and the description.');
    if (key === 'cakesOff' && !(Array.isArray(value) && value.every((name) => soldNames().includes(name)))) throw new Problem(400, 'Choose a flavour from the list.');
    if (key === 'coupons' && !(Array.isArray(value) && value.length <= 50 && value.every(isCoupon) && new Set(value.map((c) => c.code)).size === value.length)) throw new Problem(400, 'Check the coupon: the code needs 3 to 16 letters or numbers and must be new, and the discount must be a whole number, at most 90% or ₹10,000.');
    if (key === 'replies' && !(value === null || (Array.isArray(value) && value.length <= 20 && value.every((x) => x && text(x.name, 60) && (text(x.en, 800) || text(x.hi, 800)))))) throw new Problem(400, 'Every reply needs a name and a message.');
    if ((key === 'fullDates' || key === 'openDates' || key === 'closedDates') && !(Array.isArray(value) && value.every((d) => typeof d === 'string' && isDate(d)))) throw new Problem(400, 'Choose dates from the calendar.');
  }
  if (changes.length) await db.batch(changes.map(([k, v]) => db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(k, JSON.stringify(v))));
}
async function backup(db: Database) {
  const out: Row = { saved: stamp() };
  for (const table of ['settings', 'items', 'customers', 'orders', 'events', 'reviews', 'product_reviews', 'money', 'stock', 'repeats']) out[table] = (await db.prepare(`SELECT * FROM ${table}`).all()).results;
  return reply(out, 200, { 'Content-Disposition': `attachment; filename="dessert-delights-${today()}.json"` });
}

/** A deleted order takes its photos, events and review with it. */
const deleteOrders = (db: Database, where: 'id' | 'customer', id: number) => [
  `DELETE FROM photos WHERE id IN (SELECT cake FROM orders WHERE ${where} = ?1 UNION SELECT value FROM orders, json_each(orders.pics) WHERE orders.${where} = ?1 UNION SELECT value FROM orders, json_each(CASE WHEN orders.offer = '' THEN '{}' ELSE orders.offer END, '$.pics') WHERE orders.offer != '' AND orders.${where} = ?1)`,
  `DELETE FROM reviews WHERE order_id IN (SELECT id FROM orders WHERE ${where} = ?1)`, `DELETE FROM events WHERE order_id IN (SELECT id FROM orders WHERE ${where} = ?1)`, `DELETE FROM money WHERE order_id IN (SELECT id FROM orders WHERE ${where} = ?1)`, `DELETE FROM orders WHERE ${where} = ?1`,
].map((sql) => db.prepare(sql).bind(id)).concat(db.prepare('DELETE FROM alerts'));
/** Every morning at 7 in India: today's work as an alert, and photos nothing uses any more are cleared out. */
async function morning(db: Database, origin: string) {
  const now = today(), row = await db.prepare(`SELECT SUM(status IN ('confirmed', 'baking', 'ready') AND due = ?) AS due, SUM(status = 'new' OR claim != '' OR (wish != '' AND wish NOT LIKE '%"answer"%')) AS wait FROM orders WHERE status NOT IN ('done', 'cancelled')`).bind(now).first();
  const due = row?.due ?? 0, wait = row?.wait ?? 0;
  await writeRepeats(db);
  // A customer's own photos are not kept for ever: they go 90 days after the order's date.
  await db.prepare("UPDATE orders SET pics = '[]', offer = '' WHERE (pics != '[]' OR offer != '') AND status IN ('done', 'cancelled') AND due < ?").bind(today(Date.now() - 90 * 86_400_000)).run();
  await db.prepare("DELETE FROM photos WHERE created < ? AND id NOT IN (SELECT photo FROM items) AND id NOT IN (SELECT value FROM product_reviews, json_each(product_reviews.photos)) AND id NOT IN (SELECT cake FROM orders) AND id NOT IN (SELECT value FROM orders, json_each(orders.pics)) AND NOT EXISTS (SELECT 1 FROM orders WHERE offer != '' AND instr(offer, photos.id)) AND NOT EXISTS (SELECT 1 FROM settings WHERE key IN ('pictures', 'stories') AND instr(value, photos.id))").bind(new Date(Date.now() - 86_400_000).toISOString()).run();
  // On Mondays the alert also looks back at the week that ended.
  if (new Date(`${now}T00:00Z`).getUTCDay() === 1) {
    const from = today(Date.now() - 7 * 86_400_000), to = today(Date.now() - 86_400_000);
    const week = await db.prepare("SELECT (SELECT COUNT(*) FROM orders WHERE status = 'done' AND due BETWEEN ?1 AND ?2) AS n, COALESCE(SUM(CASE WHEN kind != 'spend' THEN amount END), 0) AS got, COALESCE(SUM(CASE WHEN kind = 'spend' THEN amount END), 0) AS spent, (SELECT COUNT(*) FROM stock WHERE qty <= low) AS low FROM money WHERE day BETWEEN ?1 AND ?2").bind(from, to).first();
    if (week && (week.n || week.got || week.spent)) await alertPhones(db, origin, `Last week: ${week.n} orders finished, ${rupees(week.got)} came in, ${rupees(week.spent)} spent.${week.low ? ` Running low: ${week.low}.` : ''}`, `पिछला हफ़्ता: ${week.n} ऑर्डर पूरे, ${rupees(week.got)} आए, ${rupees(week.spent)} ख़र्च हुए।${week.low ? ` कम बचा सामान: ${week.low}।` : ''}`);
  }
  if (due || wait) await alertPhones(db, origin, `Good morning. Orders for today: ${due}.${wait ? ` Waiting for you: ${wait}.` : ''}`, `सुप्रभात। आज के ऑर्डर: ${due}।${wait ? ` आपके इंतज़ार में: ${wait}।` : ''}`);
}

async function owner(env: Env, request: Request, what: string) {
  const db = env.DB;
  if (what === 'login') return login(env, request);
  await mustBeOwner(env, request);
  if (request.method === 'GET') {
    if (what === 'all') return everything(db);
    if (what === 'backup') return backup(db);
    if (what === 'money-sheet') return moneySheet(db);
    if (what === 'alert-key') return reply({ key: (await alertKey(db)).pub });
    if (what === 'alerts') return reply((await db.prepare('SELECT id, en, hi FROM alerts WHERE at > ? ORDER BY id DESC LIMIT 5').bind(new Date(Date.now() - 600_000).toISOString()).all()).results);
    throw new Problem(404, 'Not found.');
  }
  if (what === 'photo') return reply({ id: await storePhoto(db, request, 1_500_000) }, 201);
  const body = await readBody(request);
  if (what === 'logout') { await db.prepare('DELETE FROM sessions WHERE hash = ?').bind(await hash(sessionOf(request) + env.ADMIN_KEY)).run(); return reply({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) }); }
  if (what === 'phone') {
    const endpoint = String(body.endpoint ?? '');
    if (!isPhone(endpoint)) throw new Problem(400, 'Alerts do not work in this browser. Try Chrome.');
    await (body.off ? db.prepare('DELETE FROM phones WHERE endpoint = ?').bind(endpoint) : db.prepare('INSERT INTO phones (endpoint, created) VALUES (?, ?) ON CONFLICT(endpoint) DO NOTHING').bind(endpoint, stamp())).run();
    if (!body.off) await alertPhones(db, new URL(request.url).origin, 'Alerts are on. New orders will appear like this.', 'सूचनाएँ चालू हैं। नए ऑर्डर ऐसे ही दिखेंगे।');
    return reply({ ok: true });
  }
  if (what === 'order') await changeOrder(db, body);
  else if (what === 'new-order') await addOrder(db, body, text(body.source, 20) || 'phone', { price: money(body.price), advance: money(body.advance) ?? 0, note: text(body.private_note, 400) });
  else if (what === 'item') await saveItem(db, body);
  else if (what === 'item-delete') await db.prepare('DELETE FROM items WHERE id = ?').bind(text(body.id, 60)).run();
  else if (what === 'review') await db.prepare('UPDATE reviews SET shown = ? WHERE id = ?').bind(flag(body.shown), Number(body.id)).run();
  else if (what === 'review-delete') await db.prepare('DELETE FROM reviews WHERE id = ?').bind(Number(body.id)).run();
  else if (what === 'product-review') await db.prepare('UPDATE product_reviews SET shown = ? WHERE id = ?').bind(flag(body.shown), Number(body.id)).run();
  else if (what === 'product-review-delete') await db.prepare('DELETE FROM product_reviews WHERE id = ?').bind(Number(body.id)).run();
  else if (what === 'order-delete') await db.batch(deleteOrders(db, 'id', Number(body.id)));
  else if (what === 'customer') await db.prepare('UPDATE customers SET note = ? WHERE id = ?').bind(text(body.note, 400), Number(body.id)).run();
  else if (what === 'customer-delete') await db.batch([...deleteOrders(db, 'customer', Number(body.id)), db.prepare('DELETE FROM customers WHERE id = ?').bind(Number(body.id))]);
  else if (what === 'money') await saveMoney(db, body);
  else if (what === 'refund') await refund(db, body);
  else if (what === 'money-delete') await deleteMoney(db, Number(body.id));
  else if (what === 'repeat') await saveRepeat(db, body);
  else if (what === 'repeat-delete') await db.prepare('DELETE FROM repeats WHERE id = ?').bind(Number(body.id)).run();
  else if (what === 'stock') await saveStock(db, body);
  else if (what === 'stock-delete') await db.batch([db.prepare('UPDATE money SET stock_id = NULL WHERE stock_id = ?').bind(Number(body.id)), db.prepare('DELETE FROM stock WHERE id = ?').bind(Number(body.id))]);
  else if (what === 'settings') await saveSettings(db, body);
  else throw new Problem(404, 'Not found.');
  return everything(db);
}

export default {
  async scheduled(_: unknown, env: Env): Promise<void> { await morning(env.DB, env.SITE ?? 'https://example.com'); },
  async fetch(request: Request, env: Env, later?: Later): Promise<Response> {
    const url = new URL(request.url), path = url.pathname, post = request.method === 'POST';
    // Sent after the customer has their answer, so an alert can never slow down or break an order.
    const tell: Tell = (en, hi) => { const sent = alertPhones(env.DB, url.origin, en, hi).catch((e: Error) => console.error('alert', e.message)); later?.waitUntil(sent); };
    try {
      if (!post && request.method !== 'GET') throw new Problem(405, 'Not allowed.');
      // Other websites cannot send orders or changes on someone's behalf.
      if (post && request.headers.get('Origin') !== url.origin) throw new Problem(403, 'Not allowed.');
      if (!post && path.startsWith('/photo/')) return await photo(env.DB, path.slice(7));
      if (path.startsWith('/api/owner/')) return await owner(env, request, path.slice(11));
      if (!post && path === '/api/site') return await site(env.DB);
      if (!post && path === '/api/product-reviews') return await publicProductReviews(env.DB, request);
      if (post && path === '/api/coupon') return await tryCoupon(env.DB, request);
      if (post && path === '/api/product-reviews') return await submitProductReview(env.DB, request, tell);
      if (post && path === '/api/product-review/photo') return await productReviewPhoto(env.DB, request);
      if (post && path === '/api/orders') return await placeOrder(env.DB, request, tell);
      if (!post && path === '/api/order') return await showOrder(env.DB, request);
      if (post && path === '/api/order/photo') return await orderPhoto(env.DB, request, tell);
      const say = path.match(/^\/api\/order\/(accept|paid|review|change|like)$/)?.[1];
      if (post && say) return await customerSays(env.DB, request, say, tell);
      throw new Problem(404, 'Not found.');
    } catch (error) {
      if (error instanceof Problem) return reply({ error: error.message }, error.status);
      console.error(path, (error as Error).message);
      return reply({ error: 'Something went wrong. Please try again.' }, 500);
    }
  },
};
