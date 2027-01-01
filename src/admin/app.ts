/** The owner's page: five tabs, one job per screen, and always one obvious next button. */
import { h, type Child } from '../lib/dom.ts';
import { dayCount, isRush, niceDate, whatsappLink } from '../lib/order.ts';
import { hindi, occasions } from '../lib/cake.ts';
import { cleanCode, isLive, type Coupon } from '../lib/coupon.ts';
import { wordsOf, type OwnWords } from '../data/cake-about.ts';
import { cakeCatalogue, cakeFlavours, cartOrder, cupcakeBoxes, cupcakesOf, flavourOf, nameNow, priced } from '../data/cake-catalogue.ts';
import { kmWords } from '../lib/delivery.ts';
import { cancelReasons, offerMessage, reasonReplies, stepMessage, wishMessage } from '../lib/messages.ts';
import { advanceDue, canMove, clock, cleanPhone, closedOn, datesInWords, dayName, dueNow, isDayOff, orderNo, rupees, similar, stepNames, steps, stretches, weekday, type Offer, type Status, type Wish } from '../lib/shop.ts';
import { shrink } from '../lib/shrink.ts';
import { byDay, isLow, spendKinds, spentOn, tidy, totals, units, type Entry as MoneyEntry, type MonthSum } from '../lib/money.ts';
import { byPiece, cakesIn, toBuy, type Recipe } from '../lib/shopping.ts';
import { business } from '../config/business.ts';
import type { Item, Question, Sections, Story } from '../lib/live.ts';
import { festivalDates, festivalFor, festivals, type Choice } from '../lib/festival.ts';

interface Order { id: number; token: string; customer: number; source: string; status: Status; due: string; details: Record<string, string>; lang: 'en' | 'hi'; price: number | null; advance: number; paid: number; claim: string; note: string; created: string; private_note: string; remind: number; name: string; phone: string; pics: string[]; cake: string; wish: Wish | null; offer: Offer | null; cost: number | null }
interface Customer { id: number; name: string; phone: string; orders: number; spent: number | null; last: string | null; note: string }
interface Review { id: number; order_id: number; name: string; stars: number; text: string; shown: number }
interface Reply { name: string; en: string; hi: string }
interface Words { en: string; hi: string }
interface Settings { texts?: Record<string, Words>; pictures?: Record<string, string>; fullDates?: string[]; daysOff?: number[]; openDates?: string[]; closedDates?: string[]; replies?: Reply[] | null; flavours?: Words[]; news?: string; newsHi?: string; upi?: string; payee?: string; advance?: number; sections?: Sections; questions?: Question[] | null; perKg?: number; festival?: Choice; stories?: Story[]; cakePrices?: Record<string, number[]>; cakesOff?: string[]; cakeAbout?: OwnWords; coupons?: Coupon[] }
interface All { today: string; orders: Order[]; customers: Customer[]; items: Item[]; reviews: Review[]; productReviews: (Omit<Review, 'order_id'> & { product: string; photos: string[] })[]; settings: Settings; money: MoneyEntry[]; months: MonthSum[]; stock: Recipe[]; repeats: Repeat[] }
interface Repeat { id: number; name: string; about: string; amount: number; day: number }
type Start = { cakes: (Pick<Item, 'id' | 'name' | 'name_hi' | 'category' | 'home'> & { src: string })[]; texts: Record<string, Words & { where: string }>; categories: { id: string; name: string; hi: string }[]; flavours: Words[] };

const app = document.getElementById('app')!, start: Start = JSON.parse(document.getElementById('start')!.textContent!);
let hi = localStorage.getItem('dd-admin-hi') === '1';
const T = (en: string, hindiWords: string) => (hi ? hindiWords : en);
const word = (v: string) => (hi ? hindi[v] ?? v : v);
let all: All, tab = 'orders', show = 'open', back: (() => void) | null = null;

/* ---------- small helpers ---------- */
function toast(text: string, bad = false) { document.querySelector('.toast')?.remove(); const t = h('div', { className: `toast${bad ? ' bad' : ''}`, role: 'status', textContent: text }); document.body.append(t); setTimeout(() => t.remove(), bad ? 6000 : 2600); }
async function send(path: string, body?: unknown): Promise<any> {
  const photo = body instanceof Blob;
  let r: Response;
  try { r = await fetch(`/api/owner/${path}`, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': photo ? 'application/octet-stream' : 'application/json' }, body: photo ? body : JSON.stringify(body) }); } catch { throw new Error(T('No internet. Please try again.', 'इंटरनेट नहीं है। फिर कोशिश करें।')); }
  const got = await r.json().catch(() => ({ error: T('Something went wrong.', 'कुछ गड़बड़ हुई।') }));
  if (r.status === 401 && path !== 'login') { signIn(); throw new Error(T('Please sign in again.', 'फिर से साइन इन करें।')); }
  if (!r.ok) throw new Error(got.error);
  return got;
}
/** Runs a save once, however many times the button is tapped. */
const button = (words: string, run: (() => unknown) | null, look = 'btn wide') => {
  const b = h('button', { type: 'button', className: look, textContent: words });
  b.addEventListener('click', async () => { if (b.disabled || !run) return; b.disabled = true; try { await run(); } catch (e) { toast((e as Error).message, true); } finally { b.disabled = false; } });
  return b;
};
/** Orders, stock and settings saved under a cake's old name show, and match, its name today. */
function renamed(a: typeof all) {
  for (const o of a.orders) for (const k of ['what', 'flavour']) if (o.details[k]) o.details[k] = nameNow(o.details[k]);
  for (const s of a.stock) s.flavours = [...new Set(s.flavours.map(nameNow))];
  const s = a.settings; if (s.cakesOff) s.cakesOff = [...new Set(s.cakesOff.map(nameNow))]; if (s.flavours) s.flavours = s.flavours.map((f) => ({ ...f, en: nameNow(f.en), hi: nameNow(f.hi) }));
  for (const k of ['cakePrices', 'cakeAbout'] as const) { const own = s[k] as Record<string, never> | undefined; for (const old of Object.keys(own ?? {})) { const now = nameNow(old); if (now !== old) { own![now] ??= own![old]!; delete own![old]; } } }
  return a;
}
const save = async (path: string, body: unknown, done = T('Saved', 'सेव हो गया')) => { all = renamed(await send(path, body)); toast(done); void fetch('/api/site', { cache: 'reload' }).catch(() => null); /* so this phone sees the change at once */ };
type Box = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const field = (label: string, box: Box, help = '') => h('label', { className: 'field' }, h('b', { textContent: label }), box, help && h('span', { className: 'small', textContent: help }));
const input = (value: string | number | null | undefined = '', props: Record<string, unknown> = {}) => h('input', { value: String(value ?? ''), autocomplete: 'off', ...props });
const cash = (value?: number | null) => input(value || '', { inputMode: 'numeric', maxLength: 7 });
const amount = (box: HTMLInputElement) => { const v = box.value.replace(/[₹,\s]/g, ''); if (v && !/^\d+$/.test(v)) throw new Error(T('Write the amount in numbers only.', 'रक़म सिर्फ़ अंकों में लिखें।')); return v ? Number(v) : null; };
const choose = (value: string, options: [string, string][]) => { const s = h('select', {}, ...options.map(([v, words]) => h('option', { value: v, textContent: words }))); s.value = value; return s; };
/** Big buttons to choose one from. Nothing is chosen for her, so a cake never lands in the wrong place by accident. */
const pickOne = (label: string, value: string | null, options: [string, string][]) => {
  let now = value;
  const buttons = options.map(([v, words]) => { const b = h('button', { type: 'button', textContent: words, onclick: () => { now = v; paint(); } }); b.dataset.value = v; return b; });
  const paint = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === now))); paint();
  return { row: h('div', { className: 'field' }, h('b', { textContent: label }), h('div', { className: 'pills wrap', role: 'group', ariaLabel: label }, ...buttons)), get: () => now };
};
const tick = (label: string, on: unknown) => { const box = h('input', { type: 'checkbox', checked: Boolean(on) }); return { box, row: h('label', { className: 'switch' }, box, h('span', { textContent: label })) }; };
const sure = (q: string) => confirm(q);
const daysTo = (iso: string) => Math.round((Date.parse(iso) - Date.parse(all.today)) / 86_400_000);
const near = (iso: string) => { const n = daysTo(iso); return n === 0 ? T('Today', 'आज') : n === 1 ? T('Tomorrow', 'कल') : n === -1 ? T('Yesterday', 'बीता कल') : new Date(`${iso}T00:00`).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' }); };
const stepName = (s: Status) => stepNames[s][hi ? 1 : 0];
/** A cart order already carries our own published prices, so the total is known. */
const tripWords = (o: Order) => (o.details.km ? `, ${kmWords(o.details.km, hi ? 'hi' : 'en')}` : '');
const cart = (o: Order) => { const c = cartOrder(o.details.what); return c && { ...c, total: Number(o.details.total) || c.total }; };
const what = (o: Order) => cart(o)?.cakes || [o.details.what, word(o.details.occasion ?? ''), o.details.flavour, o.details.size].filter(Boolean).join(', ') || T('Cake', 'केक');
const trackLink = (o: Order) => `${location.origin}${o.lang === 'hi' ? '/hi' : ''}/order/#${o.token}`;
/** The cake, the day and the time as the customer reads them, whatever language she uses the app in. */
const whatFor = (o: Order) => { const d = o.details, mine = (v = '') => (o.lang === 'hi' ? flavourOf(v)?.nameHi ?? hindi[v] ?? v : v); return cart(o)?.cakes.replaceAll(' + ', '\n') || d.what || [d.flavour ? (o.lang === 'hi' ? `${mine(d.flavour)} केक` : `${d.flavour} cake`) : o.lang === 'hi' ? 'कस्टम केक' : 'Custom cake', d.size].filter(Boolean).join(', '); };
const whenFor = (o: Order) => [new Date(`${o.due}T00:00`).toLocaleDateString(`${o.lang}-IN`, { weekday: 'long', day: 'numeric', month: 'long' }), clock(o.details.time, o.lang)].filter(Boolean).join(', ');
const wordsFor = (o: Order, fresh = '', theirs = false) => stepMessage({ ...o, theirs, what: whatFor(o), delivery: o.details.handover === 'Delivery', fee: cart(o) ? Number(o.details.fee) || 0 : 0, hours: all.settings.texts?.hours?.[o.lang === 'hi' ? 'hi' : 'en'] }, trackLink(o), o.lang, whenFor(o), fresh);
const tell = (o: Order, fresh = '') => { location.href = whatsappLink(o.phone, wordsFor(o, fresh)); };
const asks = (o: Order) => Boolean(o.wish && !o.wish.answer && openOrder(o));
/** A website order that came sooner than the usual notice and still waits for a yes. */
const rush = (o: Order) => o.status === 'new' && o.source === 'website' && isRush(o.due, new Date(Date.parse(o.created) + 5.5 * 3600_000).toISOString().slice(0, 10), o.details.what ? 'cake' : 'custom');
const needsHer = (o: Order) => o.status === 'new' || Boolean(o.claim && o.status !== 'cancelled') || asks(o);
const noteOf = (o: Order) => all.customers.find((c) => c.id === o.customer)?.note ?? '';

const weight = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
function photoPicker(now: string) {
  let picked: Blob | null = null, original: File | null = null, plain: Blob | null = null;
  const view = h('div', {}), file = h('input', { type: 'file', accept: 'image/*', ariaLabel: T('Choose a photo', 'फ़ोटो चुनें') }), extra = h('div', { className: 'photo-extra' });
  const paint = (src: string, note = '') => view.replaceChildren(...[src ? h('img', { src, alt: '' }) : h('span', { textContent: T('📷 Tap to add a photo', '📷 फ़ोटो जोड़ने के लिए दबाएँ') }), (note || !src) && h('small', { textContent: note || T('Best by a window, in daylight, with a plain wall behind.', 'खिड़की के पास, दिन की रोशनी में, सादी दीवार के आगे सबसे अच्छी आती है।') })].filter((x): x is HTMLElement => Boolean(x)));
  const use = (b: Blob, note = '') => { picked = b; paint(URL.createObjectURL(b), note); };
  const offer = () => extra.replaceChildren(button(T('✨ Try a clean pink background', '✨ साफ़ गुलाबी बैकग्राउंड लगाकर देखें'), clean, 'btn second wide'), h('p', { className: 'small', textContent: T('Works best when the cake stands on a table. The first time takes longer, so use Wi-Fi if you can.', 'केक मेज़ पर रखा हो तो सबसे अच्छा होता है। पहली बार ज़्यादा समय लगता है, हो सके तो Wi-Fi पर करें।') }));
  async function clean() {
    const from = original!; toast(T('Working on it…', 'हो रहा है…'));
    const { cutOut } = await import('./cutout.ts').catch(() => { throw new Error(T('No internet. Please try again.', 'इंटरनेट नहीं है। फिर कोशिश करें।')); });
    const done = await cutOut(from).catch(() => { throw new Error(T('This phone could not do it. Your photo is still fine to use.', 'इस फ़ोन पर नहीं हो पाया। आपकी फ़ोटो ऐसे भी लग सकती है।')); });
    if (from !== original) return;
    if (!done) throw new Error(T('The cake was not clear enough in this photo.', 'इस फ़ोटो में केक साफ़ नहीं दिखा।'));
    use(await shrink(done));
    extra.replaceChildren(h('p', { textContent: T('Look closely at the edges and the topper. Is it good?', 'किनारे और टॉपर ध्यान से देखें। ठीक है?') }), button(T('↩ Use my original photo', '↩ मेरी पहले वाली फ़ोटो रखें'), () => { use(plain!); offer(); }, 'btn second wide'));
  }
  file.addEventListener('change', async () => { const f = file.files?.[0]; if (!f) return; try { const b = await shrink(f); original = f; plain = b; use(b, b.size < f.size ? T(`✓ Made lighter: ${weight(f.size)} → ${weight(b.size)}`, `✓ फ़ोटो हल्की की गई: ${weight(f.size)} → ${weight(b.size)}`) : ''); offer(); } catch (e) { toast((e as Error).message, true); } });
  paint(now);
  return { has: () => Boolean(picked), row: h('div', { className: 'photo-box' }, h('label', { className: 'photo-pick' }, view, file), extra), upload: async (old: string): Promise<string> => { if (!picked) return old; const { id } = await send('photo', picked); picked = null; return id; } };
}

/* ---------- frame ---------- */
/** A line drawing from our own path data, never from anything typed. */
const drawn = (d: string) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const badge = () => all.orders.filter(needsHer).length;
function frame(title: string, goBack: (() => void) | null, ...inside: Child[]) {
  back = goBack;
  const tabs: [string, string, string, () => void][] = [['orders', 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', T('Orders', 'ऑर्डर'), orders], ['money', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9 8h6M9 11h6M9 8c4.5 0 4.5 5.5 0 5.5l3.5 3.5', T('Money', 'पैसा'), moneyPage], ['stock', 'M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6M9.5 13.5v3M14.5 13.5v3', T('Stock', 'सामान'), stockPage], ['cakes', 'M4 20h16M5 20v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M5 15c1.8 1.6 3.2 1.6 4.7 0 1.5 1.6 3.1 1.6 4.6 0 1.5 1.6 2.9 1.6 4.7 0M12 11V7.500M12 4.800v.1', T('Cakes', 'केक'), cakes], ['more', 'M4 7h16M4 12h16M4 17h16', T('More', 'और'), morePage]];
  const dots: Record<string, [number, string]> = { orders: [badge(), T('need you', 'देखें')], stock: [buying().length, T('to buy', 'ख़रीदने हैं')] };
  app.replaceChildren(h('header', { className: 'bar-top' }, goBack ? button(T('‹ Back', '‹ पीछे'), close, '') : h('img', { src: '/logo-96.png', alt: '', width: 46, height: 46 }), h('h1', { className: 'grow', textContent: title })),
    h('main', { className: 'page' }, ...inside),
    h('nav', { className: 'tabs', ariaLabel: T('Main', 'मुख्य') }, ...tabs.map(([id, icon, name]) => { const b = h('button', { type: 'button' }, h('span', { ariaHidden: 'true', innerHTML: drawn(icon) }), name, Boolean(dots[id]?.[0]) && h('i', { className: `dot ${id}`, textContent: String(dots[id]![0]), ariaLabel: dots[id]!.join(' ') })); if (id === tab) b.setAttribute('aria-current', 'page'); b.addEventListener('click', () => openTab(id)); return b; })));
  scrollTo(0, 0);
}
const home = () => ({ orders, money: moneyPage, stock: stockPage, cakes, more: morePage })[tab]!();
function openTab(id: string) { tab = id; seek = ''; book = ''; trail.length = 0; history.replaceState({ depth: 0 }, ''); home(); }
/** The screens opened on top of the tab, and how far down the screen below was. Back always returns to the one she came from. */
const trail: { open: () => void; at: number }[] = [];
function go(open: () => void) { trail.push({ open, at: scrollY }); history.pushState({ depth: trail.length }, ''); open(); }
/** Shows another screen in place of this one, for example the order that was just added. */
const swap = (open: () => void) => { if (trail.length) trail[trail.length - 1]!.open = open; open(); };
addEventListener('popstate', (e) => { if (!all || document.querySelector('.enter')) return; const left = trail.splice(Math.min(trail.length, e.state?.depth ?? 0)); (trail.at(-1)?.open ?? home)(); if (left[0]) scrollTo(0, left[0].at); });
const close = () => { if (trail.length) history.back(); else home(); };

/* ---------- alerts ---------- */
const canAlert = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isApple = /iPhone|iPad/.test(navigator.userAgent), installed = matchMedia('(display-mode: standalone)').matches;
let alertsOn = false;
const rememberLang = async () => { if ('caches' in window) await (await caches.open('bakery')).put('/lang', new Response(hi ? 'hi' : 'en')); };
const phoneNow = async () => (canAlert ? (await navigator.serviceWorker.getRegistration('/admin/'))?.pushManager.getSubscription() : null) ?? null;
async function turnOn() {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error(T('Alerts are blocked. Allow notifications for this website in the phone’s settings.', 'सूचनाएँ बंद हैं। फ़ोन की सेटिंग में इस वेबसाइट को अनुमति दें।'));
  await rememberLang(); await navigator.serviceWorker.register('/admin/sw.js');
  const { key } = await send('alert-key'), raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const phone = await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw }).catch(() => { throw new Error(T('This browser cannot get alerts. Try Chrome.', 'इस ब्राउज़र में सूचनाएँ नहीं आतीं। Chrome में खोलें।')); });
  await send('phone', { endpoint: phone.endpoint }); alertsOn = true; toast(T('Alerts are on', 'सूचनाएँ चालू हैं'));
}
async function turnOff() { const phone = await phoneNow(); if (phone) { await send('phone', { endpoint: phone.endpoint, off: true }); await phone.unsubscribe(); } alertsOn = false; }
function alerts() {
  frame(T('Phone alerts', 'फ़ोन पर सूचना'), home, h('section', { className: 'card' }, h('h2', { textContent: alertsOn ? T('Alerts are on', 'सूचनाएँ चालू हैं') : T('Get an alert for every new order', 'हर नए ऑर्डर की सूचना पाएँ') }), h('p', { textContent: T('Your phone tells you about new orders, payments to check and reviews. At 7 every morning it tells you the day’s work.', 'नए ऑर्डर, जाँचने वाले भुगतान और रिव्यू की सूचना फ़ोन पर आएगी। रोज़ सुबह 7 बजे दिन का काम भी बताएगी।') }),
    canAlert ? alertsOn ? button(T('Turn off on this phone', 'इस फ़ोन पर बंद करें'), async () => { await turnOff(); alerts(); }, 'btn second wide') : button(T('Turn on alerts', 'सूचनाएँ चालू करें'), async () => { await turnOn(); alerts(); })
      : h('p', { className: 'tag new', textContent: isApple && !installed ? T('On iPhone: tap Share, then “Add to Home Screen”. Open My bakery from there and come back here.', 'iPhone पर: Share दबाएँ, फिर “Add to Home Screen”। वहाँ से खोलकर यहाँ वापस आएँ।') : T('Open this page in Chrome to get alerts.', 'सूचनाओं के लिए यह पेज Chrome में खोलें।') })), alertsOn && button(T('Send a test alert', 'जाँच के लिए सूचना भेजें'), async () => { await send('phone', { endpoint: (await phoneNow())!.endpoint }); toast(T('Sent. It should appear in a few seconds.', 'भेज दी। कुछ सेकंड में दिखेगी।')); }, 'quiet'));
}

/* ---------- baking list ---------- */
let span = 0;
function baking() {
  const last = span === 2 ? 7 : span, inside = all.orders.filter((o) => { const n = daysTo(o.due); return openOrder(o) && (span === 2 ? n >= 0 && n < last : n === last || (span === 0 && n < 0)); }), at = (o: Order) => `${o.due}${o.details.time ?? '99'}`;
  const list = inside.filter((o) => ['confirmed', 'baking', 'ready'].includes(o.status)).sort((a, b) => at(a).localeCompare(at(b))), waiting = inside.length - list.length, left = list.filter((o) => o.status !== 'ready'), flavours = new Map<string, number>();
  const add = (name: string, n = 1) => flavours.set(name, (flavours.get(name) ?? 0) + n);
  for (const o of left) { const own = cart(o); if (own) for (const x of own.items) add(x.cupcakes ? `${boxName(x.cupcakes)}, ${T('box of 6', '6 का बॉक्स')}` : `${flavourName(x.flavour)} ${x.pounds < 1 ? T('Bento', 'बेंटो') : `${x.pounds} ${T('pound', 'पाउंड')}`}`, x.count); else if (o.details.flavour) add(flavourName(o.details.flavour)); }
  const names = [T('Today', 'आज'), T('Tomorrow', 'कल'), T('Next 7 days', 'अगले 7 दिन')], total = [...flavours].map(([f, n]) => `${f} × ${n}`).join(', ');
  const lines = (o: Order) => { const d = o.details; return [d.what, cart(o) ? '' : d.idea].concat([[d.size, d.flavour, word(d.shape ?? ''), word(d.tiers ?? ''), d.colour].filter(Boolean).join(', '), d.name && `${T('Name on cake', 'केक पर नाम')}: ${d.name}`, d.handover === 'Delivery' ? `${T('🚗 Delivery', '🚗 डिलीवरी')}${tripWords(o)}${d.address ? `: ${d.address}` : ''}` : '', o.private_note && `${T('My note', 'मेरा नोट')}: ${o.private_note}`, noteOf(o) && `${T('About them', 'ग्राहक के बारे में')}: ${noteOf(o)}`]).filter((x): x is string => Boolean(x)); };
  const plain = [`${T('Baking list', 'बेकिंग लिस्ट')}: ${names[span]}`, total, ...list.map((o) => `${o.status === 'ready' ? '✅' : '▫️'} ${orderNo(o.id)} ${o.name}, ${near(o.due)} ${clock(o.details.time, hi ? 'hi' : 'en')}\n${lines(o).join('\n')}`)].filter(Boolean).join('\n\n');
  frame(T('Baking list', 'बेकिंग लिस्ट'), home, h('div', { className: 'pills' }, ...names.map((name, i) => { const b = h('button', { type: 'button', textContent: name, onclick: () => { span = i; baking(); } }); b.setAttribute('aria-pressed', String(i === span)); return b; })),
    h('section', { className: 'card' }, h('div', { className: 'row' }, h('h2', { textContent: names[span] }), h('b', { textContent: T(`${left.length} to make`, `${left.length} बनाने हैं`) })), total && h('p', { textContent: total })),
    waiting > 0 && h('p', { className: 'tag new', textContent: T(`${waiting} more not confirmed yet. See Orders.`, `${waiting} और अभी पक्के नहीं हुए। ऑर्डर में देखें।`) }),
    ...list.map((o) => h('section', { className: `card${o.status === 'ready' ? ' off' : ''}` }, h('div', { className: 'row' }, h('h3', { textContent: [near(o.due), clock(o.details.time, hi ? 'hi' : 'en')].filter(Boolean).join(', ') }), h('span', { className: `tag ${o.status}`, textContent: stepName(o.status) })), h('div', {}, h('b', { textContent: `${o.name} · ${orderNo(o.id)}` }), ...lines(o).map((x) => h('p', { textContent: x }))), o.pics.length > 0 && h('div', { className: 'shots' }, ...o.pics.map((p) => h('img', { src: `/photo/${p}`, alt: T('Photo from the customer', 'ग्राहक की फ़ोटो') }))),
      h('div', { className: 'two-up no-print' }, o.status === 'confirmed' ? button(T('Started', 'शुरू किया'), async () => { await save('order', { id: o.id, status: 'baking' }); baking(); }, 'btn') : o.status === 'baking' && button(T('It is ready', 'तैयार है'), async () => { await save('order', { id: o.id, status: 'ready' }); baking(); tell(all.orders.find((x) => x.id === o.id)!); }, 'btn'), button(T('Open order', 'ऑर्डर खोलें'), () => order(o.id), 'btn second')))),
    !list.length && h('p', { className: 'card soft', textContent: T('Nothing to bake here.', 'यहाँ बनाने को कुछ नहीं है।') }), list.length > 0 && h('div', { className: 'two-up no-print' }, button(T('Print', 'प्रिंट'), () => print(), 'btn second'), h('a', { className: 'btn second', href: `https://wa.me/?text=${encodeURIComponent(plain)}`, textContent: T('Send to helper', 'साथी को भेजें') })));
}

/* ---------- slip for the box ---------- */
function slip(id: number) {
  const o = all.orders.find((x) => x.id === id)!, d = o.details, rest = Math.max(0, (o.price ?? 0) - o.paid);
  const rows = [[niceDate(o.due), clock(d.time, 'en')].filter(Boolean).join(', '), [d.what, d.size, d.flavour].filter(Boolean).join(', '), d.name && `“${d.name}”`, d.handover === 'Delivery' ? ['Delivery', d.address].filter(Boolean).join(': ') : ''].filter((x): x is string => Boolean(x));
  frame(T('Slip for the box', 'डिब्बे की पर्ची'), () => order(id), h('section', { className: 'slip', lang: 'en' }, h('b', { textContent: 'Dessert Delights' }), h('h2', { textContent: o.name }), h('p', { textContent: orderNo(o.id) }), ...rows.map((x) => h('p', { textContent: x })), o.price !== null && h('p', { className: 'due', textContent: rest ? `To pay: ${rupees(rest)}` : 'Paid in full' }), h('small', { textContent: `100% vegetarian, eggless · ${business.phoneDisplay.replace(' ', '\u00a0')}` })),
    h('p', { className: 'soft no-print', textContent: T('Print it and stick it on the box, or copy it by hand.', 'प्रिंट करके डिब्बे पर चिपकाएँ, या हाथ से लिख लें।') }), h('div', { className: 'no-print page', style: 'padding:0' }, button(T('Print', 'प्रिंट'), () => print()), button(T('Back to the order', 'ऑर्डर पर वापस'), () => order(id), 'btn second wide')));
}

/* ---------- ready replies ---------- */
const firstReplies = (): Reply[] => { const off = all.settings.daysOff ?? [], hours = all.settings.texts?.hours; return [
  { name: 'Location', en: `We are at *${business.street}, ${business.landmark}, ${business.town}*.\nOpen ${hours?.en || business.hours}.\n\nDirections:\n${business.directions}`, hi: `हम *गजाधर भगत रोड, वोडाफ़ोन टावर के पास, नवगछिया* में हैं।\nसमय: ${hours?.hi || business.hoursHi}।\n\nरास्ता:\n${business.directions}` },
  { name: 'Timing', en: `We are open from *${hours?.en || business.hours}*.${off.length ? ` We are closed on ${closedOn(off, 'en')}.` : ''}`, hi: `हम *${hours?.hi || business.hoursHi}* खुले रहते हैं।${off.length ? ` ${closedOn(off, 'hi')} को बंद रहता है।` : ''}` },
  { name: 'How to order', en: `You can choose your cake and order here. It takes about two minutes:\n${location.origin}/`, hi: `यहाँ केक चुनकर ऑर्डर करें। लगभग दो मिनट लगते हैं:\n${location.origin}/hi/` },
  { name: 'Payment', en: 'You can pay by UPI to *{upi}*. Please send us a screenshot after paying.', hi: 'आप *{upi}* पर UPI से भुगतान कर सकते हैं। भुगतान के बाद स्क्रीनशॉट भेज दें।' },
  { name: 'Notice needed', en: `We usually need *${dayCount(business.noticeDays.cake)}* for regular cakes and *${dayCount(business.noticeDays.custom)}* for custom cakes. Need it sooner? Just ask us.`, hi: `आम तौर पर सामान्य केक के लिए *${dayCount(business.noticeDays.cake, 'hi')}* और कस्टम केक के लिए *${dayCount(business.noticeDays.custom, 'hi')}* चाहिए। जल्दी चाहिए तो हमसे पूछ लें।` },
  ...reasonReplies(),
]; };
/** The payment reply waits until her UPI ID is saved, so a customer never gets a message with a gap in it. */
const replyList = () => (all.settings.replies ?? firstReplies()).filter((x) => all.settings.upi || !`${x.en}${x.hi}`.includes('{upi}'));
const fill = (x: Reply, lang: 'en' | 'hi', name = '') => { const words = ((lang === 'hi' ? x.hi : x.en) || x.en || x.hi).replaceAll('{upi}', all.settings.upi ?? ''); return `${lang === 'hi' ? 'नमस्ते' : 'Hello'}${name && ` ${name}`},\n\n${words}\n\nDessert Delights`; };
let speak: 'en' | 'hi' = 'hi';
function replies() {
  const langs: ['hi' | 'en', string][] = [['hi', 'हिन्दी'], ['en', 'English']];
  frame(T('Ready replies', 'तैयार जवाब'), home, h('p', { className: 'soft', textContent: T('Tap Send, then choose the chat in WhatsApp. On an order page the reply goes straight to that customer.', '“भेजें” दबाएँ, फिर WhatsApp में चैट चुनें। ऑर्डर पेज से जवाब सीधे उसी ग्राहक को जाता है।') }),
    h('div', { className: 'pills' }, ...langs.map(([l, name]) => { const b = h('button', { type: 'button', textContent: name, onclick: () => { speak = l; replies(); } }); b.setAttribute('aria-pressed', String(l === speak)); return b; })),
    ...replyList().map((x) => { const words = fill(x, speak); return h('section', { className: 'card' }, h('h2', { textContent: x.name }), h('p', { textContent: words.split('\n\n').slice(1, -1).join('\n\n'), lang: speak, style: 'overflow-wrap:anywhere; white-space:pre-line' }), h('div', { className: 'two-up' }, h('a', { className: 'btn', href: `https://wa.me/?text=${encodeURIComponent(words)}`, textContent: T('Send', 'भेजें') }), button(T('Copy', 'कॉपी'), async () => { await navigator.clipboard.writeText(words); toast(T('Copied', 'कॉपी हो गया')); }, 'btn second'))); }),
    !all.settings.upi && !all.settings.replies && h('p', { className: 'soft', textContent: T('A payment reply appears here once your UPI ID is saved.', 'UPI ID सेव करते ही भुगतान वाला जवाब यहाँ दिखेगा।') }), button(T('Change these replies', 'ये जवाब बदलें'), () => go(editReplies), 'btn second wide'));
}
function editReplies() {
  const boxes = h('div', { className: 'page', style: 'padding:0' }), rows = new Map<HTMLElement, () => Reply>();
  const add = (x: Reply, open = false) => {
    const name = input(x.name, { maxLength: 40 }), en = h('textarea', { rows: 4, maxLength: 700, value: x.en }), hin = h('textarea', { rows: 4, maxLength: 700, value: x.hi, lang: 'hi' });
    const row = h('details', { className: 'card', open }, h('summary', { textContent: x.name || T('New reply', 'नया जवाब') }), field(T('Short name', 'छोटा नाम'), name), field('English', en), field('हिन्दी', hin), button(T('Delete this reply', 'यह जवाब हटाएँ'), () => { rows.delete(row); row.remove(); toast(T('Tap Save to finish', 'पूरा करने के लिए सेव दबाएँ')); }, 'quiet'));
    rows.set(row, () => ({ name: name.value.trim(), en: en.value.trim(), hi: hin.value.trim() })); boxes.append(row);
  };
  const now = all.settings.replies ?? firstReplies(), missing = reasonReplies().filter((r) => !now.some((x) => x.name === r.name));
  now.forEach((x) => add(x));
  frame(T('Change replies', 'जवाब बदलें'), replies, h('p', { className: 'soft', textContent: T('“Hello” and “Dessert Delights” are added by themselves. Write {upi} where your UPI ID should appear.', '“नमस्ते” और “Dessert Delights” अपने आप जुड़ जाते हैं। जहाँ UPI ID चाहिए वहाँ {upi} लिखें।') }), boxes, missing.length > 0 && button(T(`+ Add the ${missing.length} “cannot make it” replies`, `+ “नहीं बन पाएगा” वाले ${missing.length} जवाब जोड़ें`), () => { missing.splice(0).forEach((x) => add(x)); toast(T('Tap Save to finish', 'पूरा करने के लिए सेव दबाएँ')); }, 'btn second wide'), button(T('+ Add a reply', '+ जवाब जोड़ें'), () => add({ name: '', en: '', hi: '' }, true), 'btn second wide'),
    button(T('Save', 'सेव करें'), async () => { await save('settings', { replies: [...rows.values()].map((get) => get()).filter((x) => x.name || x.en || x.hi) }); close(); }), Boolean(all.settings.replies) && button(T('Bring back the original replies', 'पुराने जवाब वापस लाएँ'), async () => { if (sure(T('Undo all your changes to the replies?', 'जवाबों के सारे बदलाव वापस लें?'))) { await save('settings', { replies: null }); close(); } }, 'quiet'));
}

/* ---------- calendar ---------- */
/** Every date from a to b. */
const between = (a: string, b: string) => Array.from({ length: Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000) + 1 }, (_, i) => new Date(Date.parse(a) + i * 86_400_000).toISOString().slice(0, 10));
let month = '', chosenDay = '';
/** A month at a glance: how many orders each day has, which days are full, and which are days off. */
function calendar() {
  month ||= all.today.slice(0, 7); chosenDay ||= all.today;
  const lang = hi ? 'hi-IN' : 'en-IN', [y, m] = month.split('-').map(Number) as [number, number], count = new Date(Date.UTC(y, m, 0)).getUTCDate(), set = all.settings, full = set.fullDates ?? [], off = set.daysOff ?? [], openDays = set.openDates ?? [], closed = set.closedDates ?? [];
  const move = (n: number) => { month = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); chosenDay = month === all.today.slice(0, 7) ? all.today : `${month}-01`; calendar(); };
  const on = (iso: string) => all.orders.filter((o) => o.due === iso && o.status !== 'cancelled'), state = (iso: string) => (closed.includes(iso) ? 'shut' : full.includes(iso) ? 'full' : isDayOff(iso, set) ? 'off' : '');
  const days = Array.from({ length: count }, (_, i) => {
    const iso = `${month}-${String(i + 1).padStart(2, '0')}`, n = on(iso).length, s = state(iso), b = h('button', { type: 'button', className: `${s} ${n >= 3 ? 'busy' : n ? 'some' : ''} ${iso < all.today ? 'past' : ''}`, onclick: () => { chosenDay = iso; const at = scrollY; calendar(); scrollTo(0, at); } }, h('span', { textContent: String(i + 1), ariaHidden: 'true' }), n > 0 && h('b', { textContent: String(n), ariaHidden: 'true' }), h('span', { className: 'sr', textContent: [niceDate(iso, hi ? 'hi' : 'en'), T(`${n} orders`, `${n} ऑर्डर`), s === 'shut' ? T('bakery closed', 'बेकरी बंद') : s === 'full' ? T('full', 'भरा हुआ') : s === 'off' ? T('day off', 'छुट्टी') : ''].filter(Boolean).join(', ') }));
    b.setAttribute('aria-pressed', String(iso === chosenDay)); if (iso === all.today) b.setAttribute('aria-current', 'date'); if (i === 0) b.style.gridColumnStart = String(weekday(iso) + 1); return b;
  });
  const day = chosenDay, s = state(day), list = on(day).sort((a, b) => (a.details.time ?? '99').localeCompare(b.details.time ?? '99')), put = async (body: Settings) => { const at = scrollY; await save('settings', body); calendar(); scrollTo(0, at); }, ahead = (l: string[]) => l.filter((d) => d >= all.today);
  const from = input(day >= all.today ? day : all.today, { type: 'date', min: all.today }), till = input('', { type: 'date', min: all.today });
  /** Closes these days. Orders already taken stay, so she is told how many there are. */
  const shut = async (list: string[]) => {
    const waiting = all.orders.filter((o) => openOrder(o) && list.includes(o.due)).length;
    if (waiting && !sure(T(`You have ${waiting} ${waiting === 1 ? 'order' : 'orders'} in these days. ${waiting === 1 ? 'It stays' : 'They stay'} until you cancel or move ${waiting === 1 ? 'it' : 'them'}. Close anyway?`, `इन दिनों के ${waiting} ऑर्डर हैं। आप रद्द न करें या तारीख़ न बदलें तो वे बने रहेंगे। फिर भी बंद करें?`))) return;
    chosenDay = list[0]!; month = chosenDay.slice(0, 7); await put({ closedDates: [...new Set([...ahead(closed), ...list])].sort() });
  };
  const ticks = Array.from({ length: 7 }, (_, n) => { const b = h('button', { type: 'button', textContent: dayName(n, hi ? 'hi' : 'en'), onclick: () => { const next = off.includes(n) ? off.filter((d) => d !== n) : [...off, n]; if (next.length > 6) return toast(T('Keep at least one day open.', 'कम से कम एक दिन खुला रखें।'), true); void put({ daysOff: next }).catch((e: Error) => toast(e.message, true)); } }); b.setAttribute('aria-pressed', String(off.includes(n))); return b; });
  frame(T('Calendar', 'कैलेंडर'), home,
    h('section', { className: 'card' }, h('div', { className: 'row' }, h('button', { type: 'button', className: 'mini', textContent: '‹', ariaLabel: T('Month before', 'पिछला महीना'), onclick: () => move(-1) }), h('h2', { textContent: new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }) }), h('button', { type: 'button', className: 'mini', textContent: '›', ariaLabel: T('Next month', 'अगला महीना'), onclick: () => move(1) })),
      h('div', { className: 'month' }, ...Array.from({ length: 7 }, (_, n) => h('i', { ariaHidden: 'true', textContent: new Date(Date.UTC(2026, 1, 1 + n)).toLocaleDateString(lang, { weekday: 'narrow', timeZone: 'UTC' }) })), ...days),
      h('p', { className: 'key' }, ...([['some', T('Has orders', 'ऑर्डर हैं')], ['busy', T('3 or more', '3 या ज़्यादा')], ['full', T('Full', 'भरा हुआ')], ['off', T('Closed', 'बंद')]] as const).map(([c, words]) => h('span', {}, h('i', { className: c }), words)))),
    h('section', { className: 'card' }, h('div', { className: 'row' }, h('h2', { textContent: near(day) }), s && h('span', { className: 'tag new', textContent: s === 'shut' ? T('Bakery closed', 'बेकरी बंद') : s === 'full' ? T('Full', 'भरा हुआ') : T('Day off', 'छुट्टी') })),
      ...list.map((o) => h('button', { type: 'button', className: 'card line', onclick: () => go(() => order(o.id)) }, h('div', { className: 'row' }, h('b', { textContent: [clock(o.details.time, hi ? 'hi' : 'en'), o.name].filter(Boolean).join(' · ') }), h('span', { className: `tag ${o.status}`, textContent: stepName(o.status) })), h('span', { className: 'soft', textContent: what(o) }))),
      !list.length && h('p', { className: 'soft', textContent: T('No orders on this day.', 'इस दिन कोई ऑर्डर नहीं।') }),
      day >= all.today && (s === 'shut' ? button(T('Open this day again', 'यह दिन फिर खोलें'), () => put({ closedDates: ahead(closed).filter((d) => d !== day) }), 'btn second wide') : s === 'full' ? button(T('Open this day again', 'यह दिन फिर खोलें'), () => put({ fullDates: ahead(full).filter((d) => d !== day) }), 'btn second wide') : s === 'off' ? button(T('Take orders on this day anyway', 'इस दिन फिर भी ऑर्डर लें'), () => put({ openDates: [...ahead(openDays), day] }), 'btn second wide')
        : h('div', { className: 'page', style: 'padding:0' }, button(T('Full: no more orders', 'भर गया: और ऑर्डर नहीं'), () => put({ fullDates: [...ahead(full), day] }), 'btn second wide'), button(T('Bakery closed on this day', 'इस दिन बेकरी बंद'), () => shut([day]), 'btn second wide'), openDays.includes(day) && off.includes(weekday(day)) && button(T('Make it a day off again', 'फिर से छुट्टी करें'), () => put({ openDates: ahead(openDays).filter((d) => d !== day) }), 'quiet')))),
    h('section', { className: 'card' }, h('h2', { textContent: T('Close the bakery', 'बेकरी बंद करें') }), h('p', { className: 'soft', textContent: T('Going away or taking a break? Customers cannot choose these days, and the website says the bakery is closed.', 'बाहर जा रही हैं या छुट्टी है? ग्राहक ये दिन नहीं चुन सकते, और वेबसाइट पर लिखा आता है कि बेकरी बंद है।') }),
      ...stretches(ahead(closed)).map(([a, b]) => h('div', { className: 'row' }, h('b', { textContent: datesInWords(between(a, b), hi ? 'hi' : 'en') }), button(T('Open again', 'फिर खोलें'), () => put({ closedDates: ahead(closed).filter((d) => d < a || d > b) }), 'mini'))),
      field(T('From', 'कब से'), from), field(T('To', 'कब तक'), till, T('Leave empty for one day', 'एक दिन के लिए ख़ाली छोड़ें')), button(T('Close these days', 'ये दिन बंद करें'), () => { const a = from.value, b = till.value || a; if (!a || a < all.today) throw new Error(T('Choose the first day.', 'पहला दिन चुनें।')); if (b < a) throw new Error(T('The last day is before the first one.', 'आख़िरी दिन पहले दिन से पहले है।')); const list = between(a, b); if (list.length > 60) throw new Error(T('Choose 60 days or fewer.', '60 दिन या कम चुनें।')); return shut(list); }, 'btn second wide')),
    h('section', { className: 'card' }, h('h2', { textContent: T('Weekly day off', 'हफ़्ते की छुट्टी') }), h('p', { className: 'soft', textContent: T('Customers cannot choose these days, and the website shows them next to your opening hours. Orders you already have stay.', 'ग्राहक ये दिन नहीं चुन सकते, और वेबसाइट पर समय के साथ दिखते हैं। पहले से लिए ऑर्डर बने रहते हैं।') }), h('div', { className: 'pills wrap', role: 'group', ariaLabel: T('Weekly day off', 'हफ़्ते की छुट्टी') }, ...ticks)));
}

/* ---------- what sells ---------- */
let when = 0;
/** What people order most, from the orders already on this phone. Cancelled orders are left out. Money itself is on the Money tab. */
function numbers() {
  const names = [T('Last 7 days', 'पिछले 7 दिन'), T('Last 30 days', 'पिछले 30 दिन'), T('Last 12 months', 'पिछले 12 महीने')], days = [7, 30, 365][when]!;
  const inside = (from: number, to: number) => all.orders.filter((o) => { const n = -daysTo(o.due); return o.status !== 'cancelled' && n >= from && n < to; });
  const list = inside(0, days), before = inside(days, days * 2), sum = (l: Order[], pick: (o: Order) => number) => l.reduce((n, o) => n + pick(o), 0), priced = list.filter((o) => o.price), worth = sum(priced, (o) => o.price!);
  const top = (pick: (o: Order) => string | undefined) => { const n = new Map<string, number>(); for (const o of list) { const k = pick(o)?.trim(); if (k) n.set(k, (n.get(k) ?? 0) + 1); } return [...n].sort((a, b) => b[1] - a[1]).slice(0, 5); };
  const costed = list.filter((o) => o.cost !== null && o.price), spent = sum(costed, (o) => o.cost!), sold = sum(costed, (o) => o.price!);
  const table = (title: string, rows: [string, number][]) => rows.length > 0 && h('section', { className: 'card' }, h('h3', { textContent: title }), ...rows.map(([name, n]) => h('div', {}, h('div', { className: 'row' }, h('span', { textContent: name }), h('b', { textContent: String(n) })), h('i', { className: 'meter', style: `width:${Math.round((n / rows[0]![1]) * 100)}%`, ariaHidden: 'true' }))));
  const regulars = new Set(list.filter((o) => (all.customers.find((c) => c.id === o.customer)?.orders ?? 0) > 1).map((o) => o.customer)).size;
  frame(T('What sells', 'क्या बिकता है'), home, h('div', { className: 'pills' }, ...names.map((name, i) => { const b = h('button', { type: 'button', textContent: name, onclick: () => { when = i; numbers(); } }); b.setAttribute('aria-pressed', String(i === when)); return b; })),
    h('div', { className: 'sums' }, ...([[String(list.length), T('Orders', 'ऑर्डर')], [rupees(worth), T('Worth', 'कुल क़ीमत')], [rupees(priced.length ? Math.round(worth / priced.length) : 0), T('Usual order', 'औसत ऑर्डर')]] as const).map(([n, name]) => h('div', { className: 'card' }, h('span', { className: 'big', textContent: n, style: n.length > 6 ? 'font-size:22px' : '' }), h('span', { className: 'soft', textContent: name })))),
    when < 2 && h('p', { className: 'soft', textContent: T(`The ${days} days before that: ${before.length} orders worth ${rupees(sum(before, (o) => o.price ?? 0))}.`, `उससे पहले के ${days} दिन: ${before.length} ऑर्डर, क़ीमत ${rupees(sum(before, (o) => o.price ?? 0))}।`) }),
    costed.length > 0 && h('section', { className: 'card' }, h('h3', { textContent: T('Cakes with a cost written', 'जिन केक का ख़र्च लिखा है') }), h('dl', { className: 'facts' }, ...([[T('Price', 'क़ीमत'), sold], [T('Cost', 'ख़र्च'), spent], [T('Earned', 'कमाई'), sold - spent]] as [string, number][]).map(([k, v]) => h('div', {}, h('dt', { textContent: k }), h('dd', { textContent: rupees(v) })))), costed.length > 0 && costed.length < list.length && h('p', { className: 'small', textContent: T(`Counted from ${costed.length} of ${list.length} orders, the ones with a cost written.`, `${list.length} में से ${costed.length} ऑर्डर से, जिनमें ख़र्च लिखा है।`) })),
    list.length > 0 && h('p', { className: 'soft', textContent: T(`Customers who have ordered more than once: ${regulars}`, `एक से ज़्यादा बार मँगाने वाले ग्राहक: ${regulars}`) }),
    table(T('Flavours asked for most', 'सबसे ज़्यादा माँगे गए फ़्लेवर'), top((o) => o.details.flavour)), table(T('What it was for', 'किस मौक़े के लिए'), top((o) => word(o.details.occasion ?? ''))),
    table(T('Cakes people want again', 'जैसे केक लोग चाहते हैं'), top((o) => o.details.idea?.match(/^Like your (.+?)(?:\n|$)/)?.[1] ?? o.details.idea?.match(/^आपके (.+?) जैसा/)?.[1])), table(T('Where orders came from', 'ऑर्डर कहाँ से आए'), top((o) => ({ website: T('Website', 'वेबसाइट'), phone: T('Phone call', 'फ़ोन कॉल'), 'Phone call': T('Phone call', 'फ़ोन कॉल'), Instagram: T('Instagram', 'इंस्टाग्राम'), 'At the bakery': T('At the bakery', 'बेकरी पर') })[o.source] ?? o.source)),
    !list.length && h('p', { className: 'card soft', textContent: T('No orders in these days yet. The numbers fill in by themselves.', 'इन दिनों में अभी कोई ऑर्डर नहीं। हिसाब अपने आप भरेगा।') }), h('p', { className: 'soft', textContent: T('Counted by the day the order was for.', 'ऑर्डर जिस दिन के लिए था, उसी दिन से गिना गया है।') }));
}

const openOrder = (o: Order) => !['done', 'cancelled'].includes(o.status);
/** The one tap an order needs next. Steps that need an amount or a look open the order instead. */
function nextTap(o: Order): HTMLElement | null {
  const rest = Math.max(0, (o.price ?? 0) - o.paid), look = (words: string) => button(words, () => go(() => order(o.id)), 'btn wide');
  const step = (words: string, status: Status, message: boolean, body: object = {}, ask = '') => button(words, async () => { if (ask && !sure(ask)) return; await save('order', { id: o.id, status, ...body }); orders(); if (message) tell(all.orders.find((x) => x.id === o.id)!); }, 'btn wide');
  if (asks(o)) return look(T('Answer the change request', 'बदलाव का जवाब दें'));
  if (o.claim) return look(T('Check the payment', 'भुगतान जाँचें'));
  if (o.status === 'new') return look(cart(o) && (o.details.handover !== 'Delivery' || o.details.fee) ? T(`Accept for ${rupees(cart(o)!.total)}`, `${rupees(cart(o)!.total)} में लें`) : T('Set the price', 'क़ीमत बताएँ'));
  if (o.status === 'quoted') return look(T('Money came? Confirm', 'पैसा मिला? पक्का करें'));
  if (o.status === 'confirmed') return step(T('Start baking', 'बनाना शुरू करें'), 'baking', false);
  if (o.status === 'baking') return step(T('Ready, tell customer', 'तैयार है, ग्राहक को बताएँ'), 'ready', true);
  if (o.status === 'ready') return rest ? step(T(`${rupees(rest)} received, cake given`, `${rupees(rest)} मिले, केक दे दिया`), 'done', true, { received: rest }, T(`Did ${o.name} pay ${rupees(rest)} and take the cake?`, `क्या ${o.name} ने ${rupees(rest)} देकर केक ले लिया?`)) : step(T('Cake given', 'केक दे दिया'), 'done', true);
  return null;
}
let seek = '';
function orders() {
  const list = all.orders, open = list.filter(openOrder), past = list.filter((o) => !openOrder(o)).reverse();
  const on = (o: Order) => daysTo(o.due), calm = open.filter((o) => !needsHer(o));
  const groups: [string, Order[]][] = show === 'past' ? [['', past.slice(0, 100)]] : [[T('Needs you now', 'अभी देखना है'), open.filter(needsHer)], [T('Today', 'आज'), calm.filter((o) => on(o) <= 0)], [T('Tomorrow', 'कल'), calm.filter((o) => on(o) === 1)], [T('Later', 'बाद में'), calm.filter((o) => on(o) > 1)]];
  const card = (o: Order) => { const tap = show === 'open' && nextTap(o); return h('section', { className: 'card job' }, h('button', { type: 'button', className: 'open', onclick: () => go(() => order(o.id)) },
    h('span', { className: 'row' }, h('b', { textContent: o.name }), h('span', { className: `tag ${o.claim || asks(o) ? 'claim' : rush(o) ? 'rush' : o.status}`, textContent: o.claim ? T('Says paid', 'भुगतान बताया') : asks(o) ? T('Wants a change', 'बदलाव चाहिए') : rush(o) ? o.due === all.today ? T('Needed today', 'आज ही चाहिए') : T('Needed soon', 'जल्दी चाहिए') : stepName(o.status) })),
    h('span', { textContent: [near(o.due), clock(o.details.time, hi ? 'hi' : 'en'), what(o)].filter(Boolean).join(' · ') }),
    o.price !== null && h('span', { className: 'soft', textContent: o.paid >= o.price ? T(`${rupees(o.price)}, paid in full`, `${rupees(o.price)}, पूरा मिल गया`) : T(`${rupees(o.price)}, ${rupees(o.price - o.paid)} left`, `${rupees(o.price)}, ${rupees(o.price - o.paid)} बाक़ी`) }),
    o.offer?.liked && canMove(o.status) && h('span', { className: 'soft', textContent: T('❤️ Likes your picture', '❤️ आपकी फ़ोटो पसंद आई') })), tap); };
  const board = h('div', { className: 'page', style: 'padding:0' }), find = input(seek, { type: 'search', placeholder: T('Name, phone or order number', 'नाम, फ़ोन या ऑर्डर नंबर') }); find.setAttribute('aria-label', T('Find an order', 'ऑर्डर खोजें'));
  const hour = new Date().getHours(), greet = hour < 12 ? ['Good morning', 'सुप्रभात'] : hour < 17 ? ['Good afternoon', 'नमस्ते'] : ['Good evening', 'शुभ संध्या'];
  const bake = open.filter((o) => ['confirmed', 'baking'].includes(o.status) && on(o) <= 0).length, fact = (n: string, name: string, tap: () => void) => h('button', { type: 'button', onclick: tap }, h('b', { textContent: n }), h('span', { textContent: name }));
  frame(T('My bakery', 'मेरी बेकरी'), null,
    h('section', { className: 'card purse hello' }, h('div', {}, h('h2', { textContent: T(`${greet[0]}, Shruti`, `${greet[1]}, श्रुति`) }), h('span', { textContent: new Date(`${all.today}T00:00`).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) })),
      h('div', { className: 'three' }, fact(String(badge()), T('Need you', 'देखने हैं'), () => { if (show !== 'open' || seek) { show = 'open'; seek = ''; orders(); } document.querySelector('.when')?.scrollIntoView({ behavior: 'smooth' }); }), fact(String(bake), T('To bake today', 'आज बनाने हैं'), () => { span = 0; go(baking); }), fact(signed(totals(all.money.filter((e) => e.day === all.today)).came), T('Came in today', 'आज आया'), () => openTab('money')))),
    h('nav', { className: 'quick-four', ariaLabel: T('Quick buttons', 'ज़रूरी बटन') }, ...([['M12 5v14M5 12h14', T('Add order', 'ऑर्डर जोड़ें'), newOrder], ['M9 4h6v3H9zM9 5.5H7a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7.5a2 2 0 0 0-2-2h-2M8.5 12l1.2 1.2 2-2.2M8.5 17l1.2 1.2 2-2.2M14 12.5h2M14 17.5h2', T('Baking list', 'बेकिंग लिस्ट'), baking], ['M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4', T('Calendar', 'कैलेंडर'), calendar], ['M6 3h12v18l-3-2-3 2-3-2-3 2zM9.500 7.500h5M9.500 10.500h5M9.500 7.500c4.500 0 4.500 5.500 0 5.500l3.500 3', T('Add spending', 'ख़र्च लिखें'), spending]] as [string, string, () => void][]).map(([icon, name, open]) => h('button', { type: 'button', onclick: () => go(open) }, h('i', { ariaHidden: 'true', innerHTML: drawn(icon) }), h('span', { textContent: name })))),
    canAlert && !alertsOn && h('button', { type: 'button', className: 'card nudge', onclick: () => go(alerts) }, h('span', { textContent: '🔔', ariaHidden: 'true' }), h('b', { className: 'grow', textContent: T('Turn on alerts for new orders', 'नए ऑर्डर की सूचना चालू करें') }), h('span', { textContent: '›', ariaHidden: 'true' })),
    h('div', { className: 'halves', role: 'group', ariaLabel: T('Orders', 'ऑर्डर') }, ...([['open', T('Open orders', 'चल रहे ऑर्डर'), open.length], ['past', T('Finished', 'पूरे हुए'), past.length]] as [string, string, number][]).map(([k, name, n]) => { const b = h('button', { type: 'button', onclick: () => { show = k; seek = ''; const at = scrollY; orders(); scrollTo(0, at); } }, name, ' ', h('b', { textContent: String(n) })); b.setAttribute('aria-pressed', String(k === show)); return b; })),
    list.length > 0 && find, board);
  const paint = () => { const q = seek.trim().toLowerCase(), digits = q.replace(/\D/g, ''), hits = q ? list.filter((o) => o.name.toLowerCase().includes(q) || orderNo(o.id).toLowerCase().includes(q) || (digits.length > 2 && (o.phone.includes(digits) || String(1000 + o.id) === digits))).reverse().slice(0, 50) : []; board.replaceChildren(...(q ? [hits.length ? h('h2', { className: 'when', textContent: T(`Found ${hits.length}`, `${hits.length} मिले`) }) : h('p', { className: 'card soft', textContent: T('No order found. Try a name, phone number or order number.', 'कोई ऑर्डर नहीं मिला। नाम, फ़ोन या ऑर्डर नंबर से खोजें।') }), ...hits.map(card)] : usual())); };
  const usual = () => [...groups.flatMap(([name, some]) => (some.length ? [name ? h('h2', { className: 'when', textContent: `${name} (${some.length})` }) : null, ...some.map(card)] : [])),
    !groups.some(([, some]) => some.length) && h('p', { className: 'card soft', textContent: T('Nothing here right now. New orders appear by themselves.', 'अभी यहाँ कुछ नहीं है। नए ऑर्डर अपने आप दिखेंगे।') })].filter((x): x is HTMLElement => Boolean(x));
  find.addEventListener('input', () => { seek = find.value; paint(); }); paint();
}
/** The advance as buttons: none, half or all of it, or her own amount. Nothing to work out. */
function advancePick(price: HTMLInputElement, saved: number | null) {
  const share = all.settings.advance ?? 0, other = cash(), shares = [...new Set([0, share, 50, 100])].sort((a, b) => a - b), total = () => Number(price.value.replace(/[₹,\s]/g, '')) || 0;
  const part = (n: number) => (n === 100 ? total() : Math.round(total() * n / 1000) * 10);
  let now = saved === null ? String(share) : String(shares.find((n) => part(n) === saved) ?? 'other');
  if (now === 'other') other.value = String(saved);
  const own = field(T('Advance amount (₹)', 'एडवांस की रक़म (₹)'), other), row = h('div', { className: 'pills wrap', role: 'group', ariaLabel: T('Advance', 'एडवांस') });
  const paint = () => { own.hidden = now !== 'other'; row.replaceChildren(...[...shares.map(String), 'other'].map((v) => { const n = Number(v), name = v === 'other' ? T('Other', 'अलग') : n === 0 ? T('No advance', 'एडवांस नहीं') : n === 100 ? T('Full', 'पूरा') : n === 50 ? T('Half', 'आधा') : `${n}%`, b = h('button', { type: 'button', textContent: n > 0 && total() ? `${name} ${rupees(part(n))}` : name, onclick: () => { now = v; paint(); } }); b.setAttribute('aria-pressed', String(v === now)); return b; })); };
  price.addEventListener('input', paint); paint();
  return { row: h('div', { className: 'field' }, h('b', { textContent: T('Advance to ask for', 'कितना एडवांस माँगना है') }), row, own), get: () => (now === 'other' ? amount(other) ?? 0 : part(Number(now))) };
}
/** One tap says why. The message, with a polite offer of another date, is shown before it goes. */
function cancelOrder(id: number, reason = '') {
  const o = all.orders.find((x) => x.id === id);
  if (!o) return close();
  const waHi = o.lang === 'hi', own = input('', { maxLength: 200 }), other = field(waHi ? T('Write the reason in Hindi', 'हिन्दी में कारण लिखें') : T('Write the reason in English', 'कारण अंग्रेज़ी में लिखें'), own), shown = h('p', { lang: o.lang, style: 'white-space:pre-line; overflow-wrap:anywhere' });
  const picked = () => cancelReasons.find((r) => r.id === reason), fresh = () => { const r = picked(); return r ? (waHi ? r.hi : r.en) : own.value.trim(); };
  const after = () => ({ ...o, status: 'cancelled' as Status }), name = () => { const r = picked(); return r ? T(r.name, r.hindi) : own.value.trim(); };
  const pills = [...cancelReasons.map((r): [string, string] => [r.id, T(r.name, r.hindi)]), ['other', T('Another reason', 'कोई और कारण')] as [string, string]].map(([v, words]) => { const b = h('button', { type: 'button', textContent: words, onclick: () => { reason = v; paint(); if (v === 'other') own.focus(); } }); b.dataset.value = v; return b; });
  const box = h('section', { className: 'card' }, h('h2', { textContent: T('The customer will read', 'ग्राहक को यह संदेश जाएगा') }), shown);
  const paint = () => { for (const b of pills) b.setAttribute('aria-pressed', String(b.dataset.value === reason)); other.hidden = reason !== 'other'; box.hidden = !fresh(); shown.textContent = fresh() ? wordsFor(after(), fresh(), picked()?.theirs) : ''; };
  own.addEventListener('input', paint); paint();
  const cancel = async (message: boolean) => {
    if (!fresh()) throw new Error(T('Choose a reason first.', 'पहले कारण चुनें।'));
    const words = wordsFor(after(), fresh(), picked()?.theirs); await save('order', { id, status: 'cancelled', private_note: [o.private_note, `${T('Cancelled', 'रद्द')}: ${name()}`].filter(Boolean).join('\n') }, T('Order cancelled', 'ऑर्डर रद्द हो गया')); close(); if (message) location.href = whatsappLink(o.phone, words);
  };
  frame(T('Cancel this order', 'ऑर्डर रद्द करें'), home, h('section', { className: 'card' }, h('h2', { textContent: T(`Why cancel ${o.name}’s order?`, `${o.name} का ऑर्डर क्यों रद्द करें?`) }), h('div', { className: 'pills wrap', role: 'group', ariaLabel: T('Reason', 'कारण') }, ...pills), other), box,
    button(T('Cancel and tell customer', 'रद्द करें और ग्राहक को बताएँ'), () => cancel(true)), button(T('Cancel without a message', 'बिना संदेश रद्द करें'), () => cancel(false), 'btn second wide'));
}
function order(id: number) {
  const o = all.orders.find((x) => x.id === id);
  if (!o) return close();
  const again = () => order(id), d = o.details, now = dueNow(o), rest = Math.max(0, (o.price ?? 0) - o.paid);
  const change = async (body: object, message: boolean, fresh = '') => { await save('order', { id, ...body }); again(); if (message) tell(all.orders.find((x) => x.id === id)!, fresh); };
  /** Money that arrived. When it books the order, the customer gets one message saying so. */
  const gotMoney = async (n: number | null) => { if (!n) throw new Error(T('Write the amount.', 'रक़म लिखें।')); await save('order', { id, received: n }); again(); const o2 = all.orders.find((x) => x.id === id)!; if (o.status === 'quoted' && o2.status === 'confirmed') tell(o2); };
  let next: HTMLElement | null = null;
  const title = (n: number, words: string) => h('div', { className: 'title' }, h('span', { textContent: T(`Step ${n} of 5`, `5 में से चरण ${n}`) }), h('h2', { textContent: words }));
  if (o.claim) {
    const sum = cash(now);
    next = h('section', { className: 'card' }, o.status === 'quoted' ? title(2, T('Did the money arrive?', 'क्या पैसा आ गया?')) : h('h2', { textContent: T('Did the money arrive?', 'क्या पैसा आ गया?') }), h('p', { textContent: T('Open your UPI app and check. The customer says they have paid.', 'अपना UPI ऐप खोलकर देखें। ग्राहक ने बताया है कि भुगतान कर दिया।') }), o.claim !== 'yes' && h('p', {}, T('Payment number: ', 'पेमेंट नंबर: '), h('b', { textContent: o.claim })), field(T('Amount received (₹)', 'कितना मिला (₹)'), sum),
      button(T('Yes, it arrived', 'हाँ, मिल गया'), () => change({ received: amount(sum), ...(o.status === 'quoted' && { status: 'confirmed' }) }, o.status === 'quoted')), button(T('No, not yet', 'नहीं, अभी नहीं'), () => change({ claim: '' }, false), 'btn second wide'));
  } else if (o.status === 'new' || o.status === 'quoted') {
    const known = o.status === 'new' ? cart(o) : null, price = cash(o.price ?? known?.total), advance = advancePick(price, o.status === 'new' ? null : o.advance), note = h('textarea', { rows: 2, maxLength: 400, value: o.note });
    const body = () => { const p = amount(price); if (!p) throw new Error(T('Write the price first.', 'पहले क़ीमत लिखें।')); const ahead = advance.get(); if (!ahead && /advance|एडवांस|अडवांस/i.test(note.value) && !sure(T('You chose no advance, but your message talks about one. Send it anyway?', 'आपने एडवांस नहीं चुना, पर आपके संदेश में एडवांस लिखा है। फिर भी भेजें?'))) throw new Error(T('Change the message or the advance first.', 'पहले संदेश या एडवांस बदलें।')); return { price: p, advance: ahead, note: note.value, status: 'quoted' }; };
    const newNote = () => (note.value.trim() === o.note ? '' : note.value.trim());
    const past = similar(o, all.orders, all.settings.perKg), helper = past.length > 0 && h('div', { className: 'helper' }, h('b', { textContent: T('Cakes like this one before', 'पहले बने ऐसे केक') }), ...past.map((x) => h('div', { className: 'row' }, h('span', { className: 'soft', textContent: `${what(x)} · ${near(x.due)}` }), button(rupees(x.price!), () => { price.value = String(x.price); price.dispatchEvent(new Event('input')); }, 'mini'))), h('span', { className: 'small', textContent: T('Tap an amount to use it, then change it if you like.', 'रक़म दबाने पर वह लिख जाएगी, फिर चाहें तो बदलें।') }));
    const money = [!known && helper, field(T('Price (₹)', 'क़ीमत (₹)'), price, known ? d.coupon ? T(`Cart total after coupon ${d.coupon} (−${rupees(Number(d.off))}).`, `कूपन ${d.coupon} (−${rupees(Number(d.off))}) के बाद कार्ट का जोड़।`) : T('Added up from the cart at your website prices.', 'वेबसाइट की क़ीमत से कार्ट का जोड़।') : ''), advance.row, h('details', { open: Boolean(o.note) }, h('summary', { textContent: T('Add a message', 'संदेश जोड़ें') }), field(T('Message to the customer', 'ग्राहक के लिए संदेश'), note, T('Sent once, with the price.', 'क़ीमत के साथ एक ही बार जाता है।')))];
    if (o.details.handover === 'Delivery') money.splice(2, 0, h('p', { className: 'soft', textContent: d.fee ? known ? T(`🚗 Delivery${tripWords(o)}. The ${rupees(Number(d.fee))} charge is already in this price.`, `🚗 डिलीवरी${tripWords(o)}। ${rupees(Number(d.fee))} चार्ज इस क़ीमत में जुड़ा है।`) : T(`🚗 Delivery${tripWords(o)}. Add the ${rupees(Number(d.fee))} charge to your price.`, `🚗 डिलीवरी${tripWords(o)}। ${rupees(Number(d.fee))} चार्ज क़ीमत में जोड़ दें।`) : T(`🚗 They want delivery${tripWords(o)}. The charge is not in the price, so add it.`, `🚗 इन्हें डिलीवरी चाहिए${tripWords(o)}। चार्ज क़ीमत में नहीं है, जोड़ दें।`) }));
    if (o.status === 'new') next = h('section', { className: 'card' }, title(1, known ? T('Accept this order', 'यह ऑर्डर लें') : T('Set the price', 'क़ीमत बताएँ')),
      rush(o) && h('div', { className: 'hurry' }, h('b', { textContent: T(`Needed ${o.due === all.today ? 'today' : near(o.due) === 'Tomorrow' ? 'tomorrow' : `on ${near(o.due)}`}. Can you make it?`, `${near(o.due)} ही चाहिए। बन पाएगा?`) }), h('span', { textContent: T('If yes, send the price below. If not, tell the customer now.', 'हाँ, तो नीचे से क़ीमत भेजें। नहीं, तो ग्राहक को अभी बता दें।') }), button(T('Sorry, cannot make it', 'माफ़ करें, नहीं बन पाएगा'), () => go(() => cancelOrder(id, 'short')), 'btn second wide')),
      ...money, button(T('Send price on WhatsApp', 'WhatsApp पर क़ीमत भेजें'), () => change(body(), true)), button(T('Already agreed: confirm now', 'बात हो गई: अभी पक्का करें'), () => change({ ...body(), status: 'confirmed' }, true, newNote()), 'btn second wide'));
    else {
      const ahead = advanceDue(o), sum = cash();
      next = h('section', { className: 'card' }, title(2, T('Confirm the order', 'ऑर्डर पक्का करें')), h('p', { textContent: [`${T('Price', 'क़ीमत')} ${rupees(o.price ?? 0)}`, o.advance ? `${T('Advance', 'एडवांस')} ${rupees(o.advance)}` : T('No advance', 'एडवांस नहीं'), o.paid > 0 && `${T('Received', 'मिला')} ${rupees(o.paid)}`].filter(Boolean).join(' · ') }),
        ahead > 0 && button(T(`${rupees(ahead)} received: confirm`, `${rupees(ahead)} मिले: पक्का करें`), () => gotMoney(ahead)), button(ahead ? T('Confirm without payment', 'बिना पैसे के पक्का करें') : T('Customer said yes: confirm', 'ग्राहक ने हाँ कहा: पक्का करें'), () => change({ status: 'confirmed' }, true), ahead ? 'btn second wide' : 'btn wide'),
        h('details', {}, h('summary', { textContent: T('A different amount came', 'अलग रक़म मिली') }), field(T('Money received (₹)', 'कितना पैसा मिला (₹)'), sum), button(T('Save this payment', 'यह भुगतान सेव करें'), () => gotMoney(amount(sum)), 'btn second wide')),
        h('details', {}, h('summary', { textContent: T('Change the price or send it again', 'क़ीमत बदलें या फिर भेजें') }), h('div', { className: 'page', style: 'padding:0' }, ...money, button(T('Send price again', 'क़ीमत फिर भेजें'), () => change(body(), true, newNote()), 'btn wide'))));
    }
  } else {
    const to = steps[steps.indexOf(o.status as (typeof steps)[number]) + 1];
    const pic = photoPicker(o.cake ? `/photo/${o.cake}` : ''), move = async (message: boolean) => change({ status: to, ...(to === 'ready' && pic.has() && { cake: await pic.upload(o.cake) }) }, message);
    if (o.status !== 'cancelled' && to) next = h('section', { className: 'card' }, to === 'baking' ? title(3, T('Bake the cake', 'केक बनाएँ')) : to === 'ready' ? title(4, T('Finish the cake', 'केक तैयार करें')) : title(5, T('Give the cake', 'केक दें')), to === 'ready' && h('details', {}, h('summary', { textContent: T('📷 Add a photo of the finished cake', '📷 तैयार केक की फ़ोटो जोड़ें') }), pic.row),
      to === 'done' && rest > 0 && button(T(`${rupees(rest)} received, cake given`, `${rupees(rest)} मिले, केक दे दिया`), () => change({ received: rest, status: 'done' }, true)),
      to === 'baking' ? button(T('Start baking', 'बनाना शुरू करें'), () => move(false)) : button(to === 'ready' ? T('Ready, tell customer', 'तैयार है, ग्राहक को बताएँ') : rest > 0 ? T('Cake given, will pay later', 'केक दे दिया, पैसा बाद में') : T('Cake given', 'केक दे दिया'), () => move(true), to === 'done' && rest > 0 ? 'btn second wide' : 'btn wide'),
      to === 'baking' ? button(T('Start and tell customer', 'शुरू करें और ग्राहक को बताएँ'), () => move(true), 'quiet') : button(T('Do it without a message', 'बिना मैसेज के करें'), () => move(false), 'quiet'));
  }
  const wish = o.wish, ask = wish && asks(o) && h('section', { className: 'card' }, h('h2', { textContent: T('The customer asks for a change', 'ग्राहक बदलाव चाहता है') }), h('p', { textContent: `${near(o.due)} ${clock(d.time, hi ? 'hi' : 'en')} → ${[near(wish.due), clock(wish.time, hi ? 'hi' : 'en')].filter(Boolean).join(', ')}` }), wish.note && h('p', { textContent: `“${wish.note}”` }),
    h('p', { className: 'soft', textContent: T(`Orders already on that day: ${all.orders.filter((x) => x.id !== o.id && x.due === wish.due && openOrder(x)).length}`, `उस दिन के बाक़ी ऑर्डर: ${all.orders.filter((x) => x.id !== o.id && x.due === wish.due && openOrder(x)).length}`) }),
    ...([[true, T('Yes, tell customer', 'हाँ, ग्राहक को बताएँ')], [false, T('No, tell customer', 'नहीं, ग्राहक को बताएँ')]] as const).map(([yes, words]) => button(words, async () => { await save('order', { id, wish: yes ? 'yes' : 'no' }); again(); const now2 = all.orders.find((x) => x.id === id)!; location.href = whatsappLink(o.phone, wishMessage(now2, yes, trackLink(o), o.lang, whenFor(now2))); }, yes ? 'btn wide' : 'btn second wide')));
  // A picture back to the customer: this is what I can make, or this is how I would do it.
  const sent = o.offer?.pics ?? [], idea = photoPicker(''), say = h('textarea', { rows: 2, maxLength: 300, value: o.offer?.words ?? '' });
  const sendBack = openOrder(o) && h('details', { open: sent.length > 0 }, h('summary', { textContent: T('🖼️ Send a picture to the customer', '🖼️ ग्राहक को फ़ोटो भेजें') }), h('p', { className: 'soft', textContent: T('Show how you would make it, or a cake you can offer. They see it on their order page and can say they like it.', 'दिखाएँ कि आप केक कैसा बनाएँगी, या कौन सा केक दे सकती हैं। ग्राहक उसे अपने ऑर्डर पेज पर देखकर बता सकता है कि पसंद है।') }),
    sent.length > 0 && h('div', { className: 'shots' }, ...sent.map((p, i) => h('div', {}, h('a', { href: `/photo/${p}`, target: '_blank', ariaLabel: T(`Open picture ${i + 1}`, `फ़ोटो ${i + 1} खोलें`) }, h('img', { src: `/photo/${p}`, alt: '' })), p === o.offer?.liked && h('b', { textContent: T('❤️ Liked', '❤️ पसंद आई') }), button(T('Remove', 'हटाएँ'), () => change({ offer: { pics: sent.filter((x) => x !== p), words: o.offer!.words } }, false), 'quiet')))),
    sent.length < 3 && idea.row, field(T('A few words (optional)', 'कुछ शब्द (ज़रूरी नहीं)'), say),
    button(sent.length ? T('Save and tell customer', 'सेव करें और ग्राहक को बताएँ') : T('Send on WhatsApp', 'WhatsApp पर भेजें'), async () => { if (!idea.has() && !sent.length) throw new Error(T('Choose a photo first.', 'पहले फ़ोटो चुनें।')); await change({ offer: { pics: idea.has() ? [...sent, await idea.upload('')] : sent, words: say.value } }, false); location.href = whatsappLink(o.phone, offerMessage(o, trackLink(o), o.lang)); }));
  // Payment replies are offered only while money is really due.
  const asking = o.status === 'new' || advanceDue(o) > 0 || (['ready', 'done'].includes(o.status) && rest > 0);
  const quick = h('div', { className: 'pills wrap' }, ...replyList().filter((x) => asking || !/\{upi\}|advance|एडवांस/i.test(`${x.en}${x.hi}`)).map((x) => h('a', { className: 'pill', href: whatsappLink(o.phone, fill(x, o.lang, o.name)), textContent: x.name })));
  const spent = cash(o.cost), cakePic = photoPicker(o.cake ? `/photo/${o.cake}` : '');
  const rows: [string, string][] = [[T('Date', 'तारीख़'), niceDate(o.due, hi ? 'hi' : 'en')], [T('Time', 'समय'), clock(d.time, hi ? 'hi' : 'en')], [T('Order', 'ऑर्डर'), cart(o)?.cakes ?? d.what ?? ''], [T('Occasion', 'मौक़ा'), word(d.occasion ?? '')], [T('Shape', 'आकार'), [d.shape, d.tiers].filter((x): x is string => Boolean(x)).map(word).join(', ')], [T('Colour', 'रंग'), d.colour ?? ''], [T('Flavour', 'फ़्लेवर'), d.flavour ?? ''], [T('Name on cake', 'केक पर नाम'), d.name ?? ''], [T('Size', 'साइज़'), d.size ?? ''], [T('Idea', 'आइडिया'), cart(o) ? '' : d.idea ?? ''], [T('Photo', 'फ़ोटो'), d.photo && !o.pics.length ? T('Look in the chat', 'चैट में देखें') : ''], [T('Coupon', 'कूपन'), d.coupon ? `${d.coupon}, −${rupees(Number(d.off))}` : ''], [T('Collect or deliver', 'पिकअप या डिलीवरी'), d.handover ?? ''], [T('Address', 'पता'), d.address ?? ''], [T('Distance', 'दूरी'), d.km ? kmWords(d.km, hi ? 'hi' : 'en') : ''], [T('Delivery charge', 'डिलीवरी चार्ज'), d.fee ? rupees(Number(d.fee)) : ''], [T('Came from', 'कहाँ से'), o.source]];
  const pay = cash(rest), due = input(o.due, { type: 'date' }), time = input(d.time, { type: 'time' }), mine = h('textarea', { rows: 2, maxLength: 400, value: o.private_note }), price2 = cash(o.price), paid2 = cash(o.paid);
  /* How many dots are finished, and which one is happening now. */
  const spot = ({ new: [0, 0], quoted: [1, 1], confirmed: [2, -1], baking: [2, 2], ready: [3, 3], done: [5, -1] } as Partial<Record<Status, [number, number]>>)[o.status], path = spot && h('ol', { className: 'path', ariaLabel: T('Progress', 'कहाँ तक पहुँचा') }, ...[T('Price', 'क़ीमत'), T('Confirmed', 'पक्का'), T('Baking', 'बन रहा'), T('Ready', 'तैयार'), T('Given', 'दे दिया')].map((name, i) => h('li', { className: i < spot[0] ? 'did' : i === spot[1] ? 'now' : '', textContent: name })));
  frame(orderNo(o.id), home, h('div', { className: 'row' }, h('h2', { textContent: o.name }), h('span', { className: `tag ${o.status}`, textContent: stepName(o.status) })), path, ask, next, noteOf(o) && h('p', { className: 'tag new', textContent: `📝 ${noteOf(o)}` }),
    h('section', { className: 'card' }, h('h3', { textContent: T('What they want', 'क्या चाहिए') }), o.pics.length > 0 && h('div', { className: 'shots' }, ...o.pics.map((p, i) => h('a', { href: `/photo/${p}`, target: '_blank', ariaLabel: T(`Open photo ${i + 1}`, `फ़ोटो ${i + 1} खोलें`) }, h('img', { src: `/photo/${p}`, alt: '' })))), h('dl', { className: 'facts' }, ...rows.filter(([, v]) => v).map(([k, v]) => h('div', {}, h('dt', { textContent: k }), h('dd', { textContent: v })))),
      d.spot && h('a', { className: 'btn second wide', href: `https://www.google.com/maps/dir/?api=1&destination=${d.spot}`, target: '_blank', rel: 'noopener', textContent: T('Open their location', 'इनकी लोकेशन खोलें') }),
      h('div', { className: 'two-up' }, h('a', { className: 'btn second', href: `https://wa.me/${o.phone}`, textContent: 'WhatsApp' }), h('a', { className: 'btn second', href: `tel:+${o.phone}`, textContent: T('Call', 'कॉल करें') }))),
    h('section', { className: 'card folds' }, sendBack, h('details', {}, h('summary', { textContent: T('💬 Ready replies', '💬 तैयार जवाब') }), quick),
    o.price !== null && h('details', {}, h('summary', { textContent: rest ? T(`💰 Money: ${rupees(rest)} left`, `💰 पैसा: ${rupees(rest)} बाक़ी`) : T('💰 Money: paid in full', '💰 पैसा: पूरा मिल गया') }), h('dl', { className: 'facts' }, ...([[T('Price', 'क़ीमत'), o.price], [T('Received', 'मिला'), o.paid], [T('Left', 'बाक़ी'), rest]] as [string, number][]).map(([k, v]) => h('div', {}, h('dt', { textContent: k }), h('dd', { textContent: rupees(v) })))), rest > 0 && !o.claim && o.status !== 'quoted' && field(T('Got money now? (₹)', 'अभी पैसा मिला? (₹)'), pay), rest > 0 && !o.claim && o.status !== 'quoted' && button(T('Add this payment', 'यह भुगतान जोड़ें'), () => gotMoney(amount(pay)), 'btn second wide'), o.paid > 0 && button(T('Give money back', 'पैसा लौटाएँ'), () => go(() => giveBack({ order: o.id }, o.name, o.paid)), 'btn second wide'), field(T('This cake cost me about (₹)', 'इस केक पर मेरा लगभग ख़र्च (₹)'), spent, o.cost !== null && o.price ? T(`Left after ingredients: ${rupees(o.price - o.cost)}`, `सामान के बाद बचा: ${rupees(o.price - o.cost)}`) : T('If you like. It shows what this one cake earned. Shopping goes in Money.', 'चाहें तो लिखें। इससे इस एक केक की कमाई दिखती है। ख़रीदारी “पैसा” में लिखें।')), button(T('Save cost', 'ख़र्च सेव करें'), () => change({ cost: amount(spent) }, false), 'btn second wide')),
    ['ready', 'done'].includes(o.status) && h('details', {}, h('summary', { textContent: o.cake ? T('📷 Photo the customer sees', '📷 ग्राहक को दिखने वाली फ़ोटो') : T('📷 Show the customer a photo of the cake', '📷 ग्राहक को केक की फ़ोटो दिखाएँ') }), cakePic.row, button(T('Save photo', 'फ़ोटो सेव करें'), async () => { if (!cakePic.has()) throw new Error(T('Choose a photo first.', 'पहले फ़ोटो चुनें।')); await change({ cake: await cakePic.upload(o.cake) }, false); }), Boolean(o.cake) && button(T('Remove the photo', 'फ़ोटो हटाएँ'), () => change({ cake: '' }, false), 'quiet')),
    button(T('🏷️ Slip for the box', '🏷️ डिब्बे की पर्ची'), () => go(() => slip(id)), 'line-link'),
    h('details', {}, h('summary', { textContent: T('⚙️ Change, cancel or delete', '⚙️ बदलें, रद्द करें या मिटाएँ') }), h('div', { className: 'page', style: 'padding:0' }, h('div', { className: 'two-up' }, field(T('Date', 'तारीख़'), due), field(T('Pickup time', 'कितने बजे'), time)), h('div', { className: 'two-up' }, field(T('Price (₹)', 'क़ीमत (₹)'), price2), field(T('Total received (₹)', 'कुल मिला (₹)'), paid2)), field(T('My own note (customer never sees it)', 'मेरा नोट (ग्राहक को नहीं दिखता)'), mine),
      button(T('Save changes', 'बदलाव सेव करें'), () => { const p = amount(paid2) ?? 0; return change({ due: due.value, time: time.value, price: amount(price2), private_note: mine.value, ...(p !== o.paid && { paid: p }) }, false); }), button(T('Copy the customer’s link', 'ग्राहक का लिंक कॉपी करें'), async () => { await navigator.clipboard.writeText(trackLink(o)); toast(T('Copied', 'कॉपी हो गया')); }, 'btn second wide'),
      openOrder(o) ? button(T('Cancel this order', 'ऑर्डर रद्द करें'), () => go(() => cancelOrder(id)), 'quiet') : button(T('Open this order again', 'ऑर्डर फिर खोलें'), () => change({ status: 'confirmed' }, false), 'quiet'), button(T('Delete this order for ever', 'ऑर्डर हमेशा के लिए मिटाएँ'), async () => { if (sure(T('This cannot be undone. Its payments also leave your Money page. Delete this order?', 'यह वापस नहीं होगा। इसके भुगतान “पैसा” पेज से भी हट जाएँगे। ऑर्डर मिटाएँ?'))) { await save('order-delete', { id }, T('Deleted', 'मिटा दिया')); close(); } }, 'quiet')))));
}
function newOrder() {
  const name = input('', { maxLength: 60 }), phone = input('', { type: 'tel', maxLength: 20 }), due = input(all.today, { type: 'date', min: all.today }), time = input('', { type: 'time' }), item = h('textarea', { rows: 3, maxLength: 500 }), price = cash(), advance = advancePick(price, null), from = choose('Phone call', [['Phone call', T('Phone call', 'फ़ोन कॉल')], ['Instagram', T('Instagram', 'इंस्टाग्राम')], ['WhatsApp', 'WhatsApp'], ['At the bakery', T('At the bakery', 'बेकरी पर')]]), lang = choose('hi', [['hi', 'हिन्दी'], ['en', 'English']]);
  frame(T('New order', 'नया ऑर्डर'), home, h('section', { className: 'card' }, field(T('Customer name', 'ग्राहक का नाम'), name), field(T('Mobile number', 'मोबाइल नंबर'), phone), h('div', { className: 'two-up' }, field(T('Date', 'तारीख़'), due), field(T('Pickup time', 'कितने बजे'), time)), field(T('What do they want?', 'क्या चाहिए?'), item), field(T('Price (₹)', 'क़ीमत (₹)'), price, T('Leave it empty if you will decide later.', 'बाद में बताना हो तो ख़ाली छोड़ें।')), advance.row, h('div', { className: 'two-up' }, field(T('Came from', 'कहाँ से आया'), from), field(T('Message language', 'मैसेज की भाषा'), lang)),
    button(T('Save order', 'ऑर्डर सेव करें'), async () => {
      if (!cleanPhone(phone.value)) throw new Error(T('Write a 10-digit mobile number.', '10 अंकों का मोबाइल नंबर लिखें।'));
      await save('new-order', { customer: name.value, phone: phone.value, due: due.value, details: { what: item.value, time: time.value }, price: amount(price), advance: advance.get(), source: from.value, lang: lang.value });
      const id = Math.max(...all.orders.map((o) => o.id)); swap(() => order(id));
    })));
}

/* ---------- money ---------- */
let book = '', look: 'days' | 'spent' | 'months' = 'days', openDays = new Set<string>();
const spendName = (k: string) => { const s = spendKinds.find(([id]) => id === k); return s ? T(s[1], s[2]) : k; };
const monthName = (m: string, short = false) => new Date(`${m}-01T00:00Z`).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { month: short ? 'short' : 'long', year: 'numeric', timeZone: 'UTC' });
const signed = (n: number) => (n < 0 ? `−${rupees(-n)}` : rupees(n));
/** One line of the money book in her words: who paid, what was sold, or what it was spent on. */
function entryWords(e: MoneyEntry): [string, string] {
  if (e.kind === 'order') { const o = all.orders.find((x) => x.id === e.order_id); return [o?.name ?? orderNo(e.order_id!), [o && orderNo(o.id), e.amount < 0 ? T('money given back', 'पैसा लौटाया') : ''].filter(Boolean).join(' · ')]; }
  if (e.kind === 'sale') return [e.about || T('Sale', 'बिक्री'), [e.amount < 0 ? T('money given back', 'पैसा लौटाया') : T('Sold without an order', 'बिना ऑर्डर की बिक्री'), e.note].filter(Boolean).join(' · ')];
  const s = all.stock.find((x) => x.id === e.stock_id); if (!s && e.note) return [e.note, spendName(e.about)];
  return [s?.name ?? spendName(e.about), [s && `${amountOf(e.qty ?? 0, s.unit)}`, s && spendName(e.about), e.note].filter(Boolean).join(' · ')];
}
const moneyLine = (e: MoneyEntry) => { const [name, about] = entryWords(e), out = e.kind === 'spend' ? -e.amount : e.amount; return h('button', { type: 'button', onclick: () => go(() => entry(e.id)) }, h('span', { className: 'row' }, h('b', { textContent: name }), h('span', { className: out < 0 ? 'minus' : 'plus', textContent: out < 0 ? signed(out) : `+${rupees(out)}` })), about && h('span', { className: 'soft', textContent: about })); };
/** What came in, what went out and what is left: one month at a time. */
function moneyPage() {
  book ||= all.today.slice(0, 7);
  const thisMonth = all.today.slice(0, 7), list = all.money.filter((e) => e.day.startsWith(book)), sum = all.months.find((m) => m.month === book) ?? { came: 0, spent: 0 }, left = sum.came - sum.spent, now = totals(all.money.filter((e) => e.day === all.today));
  const first = all.months.at(-1)?.month ?? thisMonth, move = (n: number) => { const [y, m] = book.split('-').map(Number) as [number, number]; book = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); moneyPage(); };
  const arrow = (n: number, words: string, off: boolean) => { const b = h('button', { type: 'button', className: 'mini', textContent: n < 0 ? '‹' : '›', ariaLabel: words, onclick: () => move(n) }); b.disabled = off; return b; };
  const owing = all.orders.filter((o) => !['new', 'quoted', 'cancelled'].includes(o.status) && o.price !== null && o.price > o.paid), owed = owing.reduce((n, o) => n + o.price! - o.paid, 0);
  const pages = [['days', T('By day', 'दिन से')], ['spent', T('Spent on', 'ख़र्च कहाँ')], ['months', T('By month', 'महीने से')]] as const;
  const nothing = (words: string) => h('p', { className: 'card soft', textContent: words });
  const days = () => { const all2 = byDay(list); return all2.length ? all2.map((d) => { const open = openDays.has(d.day) || (d.day === all.today && !openDays.has(`-${d.day}`)), box = h('details', { className: 'card day', open }, h('summary', {}, h('b', { textContent: near(d.day) }), h('span', {}, d.came !== 0 && h('b', { className: d.came < 0 ? 'minus' : 'plus', textContent: d.came < 0 ? signed(d.came) : `+${rupees(d.came)}` }), d.spent > 0 && h('b', { className: 'minus', textContent: `−${rupees(d.spent)}` }))), h('div', { className: 'lines' }, ...d.entries.map(moneyLine)));
    box.addEventListener('toggle', () => { openDays.delete(d.day); openDays.delete(`-${d.day}`); openDays.add(box.open ? d.day : `-${d.day}`); }); return box; }) : [nothing(sum.came || sum.spent ? T('Days are kept for about a year. The totals above stay for ever.', 'दिनों का हिसाब लगभग एक साल रहता है। ऊपर का जोड़ हमेशा रहेगा।') : T('Nothing here yet. Order payments appear by themselves. Add your shopping and other sales with the buttons above.', 'अभी कुछ नहीं। ऑर्डर का पैसा अपने आप दिखेगा। ख़रीदारी और बाक़ी बिक्री ऊपर के बटन से जोड़ें।'))]; };
  const spent = () => { const sums = spentOn(list), most = sums[0]?.[1] ?? 1; return [sums.length ? h('section', { className: 'card' }, ...sums.map(([k, n]) => h('div', {}, h('div', { className: 'row' }, h('span', { textContent: spendName(k) }), h('b', { textContent: rupees(n) })), h('i', { className: 'meter', style: `width:${Math.max(4, Math.round(n / most * 100))}%` })))) : nothing(T('No spending written in this month.', 'इस महीने कोई ख़र्च नहीं लिखा।'))]; };
  const months = () => { const year = book.slice(0, 4), y = all.months.filter((m) => m.month.startsWith(year)).reduce((n, m) => ({ came: n.came + m.came, spent: n.spent + m.spent }), { came: 0, spent: 0 }), row = (title: string, m: { came: number; spent: number }) => [h('span', { className: 'row' }, h('b', { textContent: title }), h('b', { className: m.came < m.spent ? 'minus' : 'plus', textContent: signed(m.came - m.spent) })), h('span', { className: 'soft', textContent: T(`${rupees(m.came)} came in, ${rupees(m.spent)} spent`, `${rupees(m.came)} आए, ${rupees(m.spent)} ख़र्च`) })];
    return all.months.length ? [h('section', { className: 'card lines' }, h('div', { style: 'cursor:default' }, ...row(T(`All of ${year}`, `पूरा साल ${year}`), y))), h('section', { className: 'card lines' }, ...all.months.map((m) => h('button', { type: 'button', onclick: () => { book = m.month; look = 'days'; moneyPage(); } }, ...row(monthName(m.month), m))))] : [nothing(T('Your months appear here by themselves.', 'आपके महीने यहाँ अपने आप दिखेंगे।'))]; };
  frame(T('Money', 'पैसा'), null,
    h('section', { className: 'card purse' }, h('div', { className: 'row' }, arrow(-1, T('Month before', 'पिछला महीना'), book <= first), h('h2', { textContent: monthName(book) }), arrow(1, T('Next month', 'अगला महीना'), book >= thisMonth)),
      h('div', {}, h('span', { textContent: left < 0 ? T('Spent more than came in', 'आमदनी से ज़्यादा ख़र्च') : T('Left with you', 'आपके पास बचा') }), h('b', { className: 'big', textContent: signed(left) })),
      h('div', { className: 'two' }, h('div', {}, h('span', { textContent: T('Came in', 'आया') }), h('b', { textContent: signed(sum.came) })), h('div', {}, h('span', { textContent: T('Spent', 'ख़र्च') }), h('b', { textContent: rupees(sum.spent) }))),
      book === thisMonth && h('p', { textContent: T(`Today: ${signed(now.came)} in, ${rupees(now.spent)} spent`, `आज: ${signed(now.came)} आए, ${rupees(now.spent)} ख़र्च`) })),
    h('div', { className: 'tools' }, button(T('+ Add spending', '+ ख़र्च लिखें'), () => go(() => spending()), 'btn'), button(T('+ Add a sale', '+ बिक्री लिखें'), () => go(sale), 'btn second')),
    owed > 0 && h('details', { className: 'card day' }, h('summary', {}, h('b', { textContent: T('Still to collect', 'अभी लेना बाक़ी') }), h('b', { textContent: rupees(owed) })), h('div', { className: 'lines' }, ...owing.map((o) => h('button', { type: 'button', onclick: () => go(() => order(o.id)) }, h('span', { className: 'row' }, h('b', { textContent: o.name }), h('b', { textContent: rupees(o.price! - o.paid) })), h('span', { className: 'soft', textContent: `${near(o.due)} · ${stepName(o.status)}` }))))),
    h('div', { className: 'pills' }, ...pages.map(([k, name]) => { const b = h('button', { type: 'button', textContent: name, onclick: () => { look = k; const at = scrollY; moneyPage(); scrollTo(0, at); } }); b.setAttribute('aria-pressed', String(k === look)); return b; })),
    ...(look === 'days' ? days() : look === 'spent' ? spent() : months()),
    h('section', { className: 'card lines' }, h('button', { type: 'button', onclick: () => go(monthly) }, h('b', { textContent: T('🔁 Monthly costs', '🔁 हर महीने के ख़र्च') }), h('span', { className: 'soft', textContent: all.repeats.length ? T(`${rupees(everyMonth())} a month, written by itself`, `हर महीने ${rupees(everyMonth())}, अपने आप लिखा जाता है`) : T('Rent, pay, internet: write them once', 'किराया, तनख़्वाह, इंटरनेट: एक बार लिखें') }))),
    all.months.length > 0 && h('a', { className: 'btn second wide', href: '/api/owner/money-sheet', textContent: T('Download for Excel', 'Excel के लिए डाउनलोड करें') }));
}
const everyMonth = () => all.repeats.reduce((n, r) => n + r.amount, 0);
/** Costs that come every month. The app writes each one into the money book on its day. */
function monthly() {
  frame(T('Monthly costs', 'हर महीने के ख़र्च'), home, h('p', { className: 'soft', textContent: T('Write a cost once. It is added to your spending every month on its day. If one month is different, change that line in Money.', 'ख़र्च एक बार लिखें। हर महीने उसी दिन अपने आप जुड़ जाएगा। किसी महीने रक़म अलग हो तो “पैसा” में वह लाइन बदल दें।') }),
    all.repeats.length > 0 && h('section', { className: 'card lines' }, ...all.repeats.map((r) => h('button', { type: 'button', onclick: () => go(() => repeat(r)) }, h('span', { className: 'row' }, h('b', { textContent: r.name }), h('b', { className: 'minus', textContent: rupees(r.amount) })), h('span', { className: 'soft', textContent: `${T(`Day ${r.day} of the month`, `महीने की ${r.day} तारीख़`)} · ${spendName(r.about)}` })))),
    button(T('+ Add a monthly cost', '+ हर महीने का ख़र्च जोड़ें'), () => go(() => repeat())));
}
function repeat(r?: Repeat) {
  const name = input(r?.name, { maxLength: 60 }), sum = cash(r?.amount), kind = spendPick(r?.about ?? null), day = input(r?.day ?? 1, { inputMode: 'numeric', maxLength: 2 }), now = tick(T('Count it for this month too', 'इस महीने के लिए भी गिनें'), true);
  frame(r ? r.name : T('New monthly cost', 'हर महीने का नया ख़र्च'), home, h('section', { className: 'card' }, field(T('What is it?', 'क्या है?'), name, T('For example: shop rent', 'जैसे: दुकान का किराया')), field(T('How much each month? (₹)', 'हर महीने कितना? (₹)'), sum), kind.row, field(T('On which day of the month?', 'महीने की किस तारीख़ को?'), day, T('From 1 to 31. In short months it uses the last day.', '1 से 31। छोटे महीने में आख़िरी दिन।')), !r && now.row, !r && h('span', { className: 'small', textContent: T('Untick this if you have already written it this month.', 'इस महीने पहले ही लिख चुकी हैं तो यह हटा दें।') }),
      button(T('Save', 'सेव करें'), async () => { const n = Number(day.value); if (!(Number.isInteger(n) && n >= 1 && n <= 31)) throw new Error(T('Write a day from 1 to 31.', '1 से 31 के बीच तारीख़ लिखें।')); if (!name.value.trim()) throw new Error(T('Write a name.', 'नाम लिखें।')); await save('repeat', { ...(r && { id: r.id }), name: name.value, amount: need(amount(sum)), about: needKind(kind.get()), day: n, thisMonth: now.box.checked }); close(); })),
    r && button(T('Stop this cost', 'यह ख़र्च बंद करें'), async () => { if (sure(T('Stop adding this every month? What is already written stays.', 'इसे हर महीने जोड़ना बंद करें? जो लिखा जा चुका है वह रहेगा।'))) { await save('repeat-delete', { id: r.id }, T('Stopped', 'बंद कर दिया')); close(); } }, 'quiet'));
}
const dayBox = (day = all.today) => input(day, { type: 'date', max: all.today });
const need = (n: number | null) => { if (!n) throw new Error(T('Write the amount.', 'रक़म लिखें।')); return n; };
const needKind = (k: string | null) => { if (!k) throw new Error(T('Choose what it was for.', 'किस चीज़ पर, वह चुनें।')); return k; };
/** After a save the month on show is the one it belongs to, so she sees it land. */
const saved = (day: string) => { book = day.slice(0, 7); look = 'days'; openDays.add(day); close(); };
const spendPick = (now: string | null) => pickOne(T('What was it for?', 'किस चीज़ पर?'), now, spendKinds.map(([k, en, hin]): [string, string] => [k, T(en, hin)]));
function spending() {
  const sum = cash(), kind = spendPick(null), note = input('', { maxLength: 200 }), day = dayBox();
  frame(T('Add spending', 'ख़र्च लिखें'), home, h('section', { className: 'card' }, field(T('How much? (₹)', 'कितना? (₹)'), sum), kind.row, field(T('Note (optional)', 'नोट (ज़रूरी नहीं)'), note, T('For example: the shop or what you bought', 'जैसे: दुकान का नाम या क्या ख़रीदा')), field(T('Which day?', 'किस दिन?'), day), button(T('Save', 'सेव करें'), async () => { await save('money', { kind: 'spend', amount: need(amount(sum)), about: needKind(kind.get()), note: note.value, day: day.value }); saved(day.value); })),
    button(T('🔁 Does it come every month? Write it once', '🔁 हर महीने आता है? एक बार लिखें'), () => swap(() => repeat()), 'quiet'),
    h('p', { className: 'soft center-text', textContent: T('To count what you bought as well, open it in Stock and tap “I bought this”.', 'सामान भी गिनना हो तो उसे “सामान” में खोलकर “मैंने यह ख़रीदा” दबाएँ।') }));
}
function sale() {
  const sum = cash(), about = input('', { maxLength: 60 }), day = dayBox();
  frame(T('Add a sale', 'बिक्री लिखें'), home, h('p', { className: 'soft', textContent: T('For things sold without an order, like brownies at the counter. Order payments are added by themselves.', 'जो बिना ऑर्डर के बिका, जैसे काउंटर पर ब्राउनी। ऑर्डर का पैसा अपने आप जुड़ता है।') }), h('section', { className: 'card' }, field(T('How much came in? (₹)', 'कितना मिला? (₹)'), sum), field(T('What did you sell? (optional)', 'क्या बेचा? (ज़रूरी नहीं)'), about), field(T('Which day?', 'किस दिन?'), day), button(T('Save', 'सेव करें'), async () => { await save('money', { kind: 'sale', amount: need(amount(sum)), about: about.value, day: day.value }); saved(day.value); })));
}
/** One line of the money book: put it right, give it back, or take it out. */
function entry(id: number) {
  const e = all.money.find((x) => x.id === id);
  if (!e) return close();
  const [name, about] = entryWords(e), day = dayBox(e.day), sum = cash(e.amount), kind = spendPick(e.about), sold = input(e.about, { maxLength: 60 }), note = input(e.note, { maxLength: 200 }), put = (body: object) => async () => { await save('money', { id, day: day.value, ...(body instanceof Function ? body() : body) }); saved(day.value); };
  const remove = (words: string) => button(T('Delete this line', 'यह लाइन मिटाएँ'), async () => { if (sure(words)) { await save('money-delete', { id }, T('Deleted', 'मिटा दिया')); close(); } }, 'quiet'), o = all.orders.find((x) => x.id === e.order_id), most = o ? Math.min(e.amount, o.paid) : e.amount;
  const back2 = e.amount > 0 && most > 0 && button(T('Give money back', 'पैसा लौटाएँ'), () => go(() => giveBack(o ? { order: o.id } : { sale: e.id }, name, most)), 'btn second wide');
  if (e.kind === 'order' || e.amount < 0) return frame(name, home, h('section', { className: 'card' }, h('h2', { textContent: e.amount < 0 ? signed(e.amount) : `+${rupees(e.amount)}` }), about && h('p', { className: 'soft', textContent: about }), field(T('Which day was it?', 'किस दिन?'), day), button(T('Save the day', 'दिन सेव करें'), put({}), 'btn second wide')), e.kind === 'order' ? o && back2 : back2, o && button(T('Open this order', 'यह ऑर्डर खोलें'), () => go(() => order(o.id)), 'btn second wide'),
    remove(e.amount < 0 ? T('Delete this refund? The money counts as yours again.', 'यह वापसी मिटाएँ? पैसा फिर आपकी कमाई में गिना जाएगा।') : T(`Delete this only if the money never came. The order will show ${rupees(e.amount)} as not paid. If you returned it, use “Give money back” instead.`, `पैसा आया ही नहीं था, तभी मिटाएँ। ऑर्डर में ${rupees(e.amount)} बाक़ी दिखेंगे। पैसा लौटाया है तो “पैसा लौटाएँ” दबाएँ।`)));
  const spend = e.kind === 'spend';
  frame(spend ? T('Spending', 'ख़र्च') : T('Sale', 'बिक्री'), home, h('section', { className: 'card' }, h('h2', { textContent: name }), about && h('p', { className: 'soft', textContent: about }), field(T('Amount (₹)', 'रक़म (₹)'), sum), spend ? kind.row : field(T('What did you sell?', 'क्या बेचा?'), sold), spend && field(T('Note (optional)', 'नोट (ज़रूरी नहीं)'), note), field(T('Which day?', 'किस दिन?'), day),
      button(T('Save changes', 'बदलाव सेव करें'), put(() => ({ amount: need(amount(sum)), about: spend ? needKind(kind.get()) : sold.value, note: spend ? note.value : e.note })))),
    !spend && back2, remove(e.qty ? T('Delete this? What it added to your stock is taken out too.', 'इसे मिटाएँ? इससे सामान में जो जुड़ा था वह भी घट जाएगा।') : T('Delete this?', 'इसे मिटाएँ?')));
}
/** A refund, for an order or a sale. */
function giveBack(from: { order: number } | { sale: number }, name: string, most: number) {
  const sum = cash(most), day = dayBox();
  frame(T('Give money back', 'पैसा लौटाएँ'), home, h('section', { className: 'card' }, h('h2', { textContent: name }), field(T('How much did you return? (₹)', 'कितना लौटाया? (₹)'), sum, T(`Up to ${rupees(most)}. Return it yourself by UPI or cash first.`, `ज़्यादा से ज़्यादा ${rupees(most)}। पहले ख़ुद UPI या नक़द से लौटा दें।`)), field(T('Which day?', 'किस दिन?'), day), button(T('Save the refund', 'वापसी सेव करें'), async () => { const n = need(amount(sum)); if (n > most) throw new Error(T(`The most is ${rupees(most)}.`, `ज़्यादा से ज़्यादा ${rupees(most)}।`)); await save('refund', { ...from, amount: n, day: day.value }, T('Refund saved', 'वापसी सेव हो गई')); close(); })),
    h('p', { className: 'soft', textContent: T('It is taken off your earnings, and the customer is not asked for it again.', 'यह आपकी कमाई से घट जाएगा, और ग्राहक से दोबारा नहीं माँगा जाएगा।') }));
}

/* ---------- stock ---------- */
const unitName = (u: string) => { const x = units.find(([id]) => id === u); return x ? T(x[1], x[2]) : u; };
const amountOf = (n: number, u: string) => `${tidy(n).toLocaleString('en-IN', { maximumFractionDigits: 3 })} ${!hi && n === 1 ? unitName(u).replace(/s$/, '') : unitName(u)}`;
const count = (value: number | string = '') => input(value, { inputMode: 'decimal', maxLength: 8 });
const counted = (box: HTMLInputElement, or?: number) => { const v = box.value.trim().replace(',', '.'); if (!v && or !== undefined) return or; if (!/^(\d+\.?\d*|\.\d+)$/.test(v)) throw new Error(T('Write how much as a number, like 2 or 2.5.', 'कितना है, अंकों में लिखें, जैसे 2 या 2.5।')); return Number(v); };
/** Agreed orders for the next 7 days that still have to be made. */
const ahead = () => all.orders.filter((o) => ['confirmed', 'baking'].includes(o.status) && daysTo(o.due) < 7);
const buying = () => toBuy(all.stock, ahead(), all.settings.perKg);
/** Small amounts are written in grams or ml, which is how recipes say them. */
const small = (unit: string): [string, number] => (unit === 'kg' ? ['g', 1000] : unit === 'litre' ? ['ml', 1000] : [unit, 1]);
/** Only to save typing on the first day. Nothing is added until she saves it. */
const common: [string, string, string][] = [['Maida', 'मैदा', 'kg'], ['Sugar', 'चीनी', 'kg'], ['Butter', 'मक्खन', 'kg'], ['Whipping cream', 'व्हिपिंग क्रीम', 'litre'], ['Milk', 'दूध', 'litre'], ['Cocoa powder', 'कोको पाउडर', 'g'], ['Dark chocolate', 'डार्क चॉकलेट', 'kg'], ['Baking powder', 'बेकिंग पाउडर', 'g'], ['Cake boxes', 'केक के डिब्बे', 'pieces'], ['Cake boards', 'केक बोर्ड', 'pieces'], ['Candles', 'मोमबत्ती', 'packets']];
function stockPage() {
  const low = buying(), fine = all.stock.filter((s) => !low.some((x) => x.s === s)), coming = ahead(), unread = coming.filter((o) => { const list = cakesIn(o, all.settings.perKg); return !list || list.some((c) => c.cupcakes); }), planned = all.stock.some((s) => s.uses > 0), ideas = common.filter(([en, hin]) => !all.stock.some((s) => [en, hin].some((n) => n.toLowerCase() === s.name.toLowerCase())));
  const line = (s: Recipe, need = 0, short = 0) => h('button', { type: 'button', onclick: () => go(() => stockItem(s.id)) }, h('span', { className: 'row' }, h('b', { textContent: s.name }), (short > 0 || isLow(s)) && h('span', { className: `tag ${s.qty ? 'low' : 'gone'}`, textContent: short ? T(`Buy ${amountOf(short, s.unit)}`, `${amountOf(short, s.unit)} ख़रीदें`) : s.qty ? T('Running low', 'कम बचा') : T('Finished', 'ख़त्म') })), h('span', { className: 'soft', textContent: [T(`${amountOf(s.qty, s.unit)} left`, `${amountOf(s.qty, s.unit)} बचा`), need > 0 && T(`orders need ${amountOf(need, s.unit)}`, `ऑर्डर के लिए ${amountOf(need, s.unit)} चाहिए`)].filter(Boolean).join(' · ') }));
  const shopping = `${T('To buy', 'ख़रीदना है')}:\n${low.map(({ s, short }) => `▫️ ${s.name}${short ? `: ${amountOf(short, s.unit)}` : ''} (${T(`${amountOf(s.qty, s.unit)} left`, `${amountOf(s.qty, s.unit)} बचा`)})`).join('\n')}`;
  frame(T('Stock', 'सामान'), null, !all.stock.length && h('section', { className: 'card' }, h('h2', { textContent: T('Know what is left in your kitchen', 'रसोई में क्या बचा है, जानें') }), h('p', { textContent: T('Add the things you buy often. Write how much you have, and the app tells you when something is running low.', 'जो सामान अक्सर ख़रीदती हैं, वह जोड़ें। कितना है लिखें, कम होने पर ऐप बता देगा।') })),
    low.length > 0 && h('h2', { className: 'when', textContent: T(`Buy soon (${low.length})`, `जल्दी ख़रीदें (${low.length})`) }), low.length > 0 && h('section', { className: 'card lines' }, ...low.map((x) => line(x.s, x.need, x.short))),
    low.length > 0 && h('a', { className: 'btn second wide', href: `https://wa.me/?text=${encodeURIComponent(shopping)}`, textContent: T('Send this list on WhatsApp', 'यह लिस्ट WhatsApp पर भेजें') }),
    planned && coming.length > 0 && h('p', { className: 'soft', textContent: T(`Counted for ${coming.length - unread.length} confirmed order${coming.length - unread.length === 1 ? '' : 's'} in the next 7 days.`, `अगले 7 दिन के ${coming.length - unread.length} पक्के ऑर्डर के हिसाब से।`) }),
    planned && unread.length > 0 && h('details', { className: 'card day' }, h('summary', {}, h('b', { textContent: T('Not counted: cupcakes, or no weight written', 'नहीं गिने: कपकेक, या वज़न नहीं लिखा') }), h('b', { textContent: String(unread.length) })), h('div', { className: 'lines' }, ...unread.map((o) => h('button', { type: 'button', onclick: () => go(() => order(o.id)) }, h('b', { textContent: o.name }), h('span', { className: 'soft', textContent: `${near(o.due)} · ${what(o)}` }))))),
    fine.length > 0 && h('h2', { className: 'when', textContent: T(`Enough (${fine.length})`, `काफ़ी है (${fine.length})`) }), fine.length > 0 && h('section', { className: 'card lines' }, ...fine.map((s) => line(s))),
    button(T('+ Add a thing', '+ सामान जोड़ें'), () => go(() => stockEdit())),
    all.stock.length < 6 && ideas.length > 0 && h('section', { className: 'card' }, h('b', { textContent: T('Quick start: tap one to add it', 'जल्दी शुरू करें: दबाकर जोड़ें') }), h('div', { className: 'pills wrap' }, ...ideas.map(([en, hin, unit]) => h('button', { type: 'button', textContent: T(en, hin), onclick: () => go(() => stockEdit(undefined, T(en, hin), unit)) })))));
}
function stockItem(id: number) {
  const s = all.stock.find((x) => x.id === id);
  if (!s) return close();
  const now = count(tidy(s.qty)), more = count(), price = cash(), day = dayBox(), bought = all.money.filter((e) => e.stock_id === id && e.qty), packing = /box|board|pack|डिब्ब|बोर्ड|पैक/i.test(s.name), again = () => { stockItem(id); };
  frame(s.name, home,
    h('section', { className: 'card' }, h('div', { className: 'row' }, h('span', { className: 'big', textContent: amountOf(s.qty, s.unit) }), isLow(s) && h('span', { className: `tag ${s.qty ? 'low' : 'gone'}`, textContent: s.qty ? T('Running low', 'कम बचा') : T('Finished', 'ख़त्म') })), field(T(`How much is left now? (${unitName(s.unit)})`, `अभी कितना बचा है? (${unitName(s.unit)})`), now, T('Look in the kitchen and write it. Once a week is enough.', 'रसोई में देखकर लिखें। हफ़्ते में एक बार काफ़ी है।')), button(T('Save', 'सेव करें'), async () => { await save('stock', { ...s, qty: counted(now) }); again(); }, 'btn second wide')),
    h('section', { className: 'card' }, h('h2', { textContent: T('I bought this', 'मैंने यह ख़रीदा') }), h('div', { className: 'two-up' }, field(T(`How much? (${unitName(s.unit)})`, `कितना? (${unitName(s.unit)})`), more), field(T('Price paid (₹)', 'कितने में (₹)'), price)), field(T('Which day?', 'किस दिन?'), day), button(T('Add to stock and spending', 'सामान और ख़र्च में जोड़ें'), async () => { await save('money', { kind: 'spend', about: packing ? 'packing' : 'ingredients', amount: need(amount(price)), stock: id, qty: counted(more), day: day.value }, T('Added to stock and Money', 'सामान और पैसे में जुड़ गया')); again(); })),
    h('section', { className: 'card lines' }, h('button', { type: 'button', onclick: () => go(() => recipe(s)) }, h('b', { textContent: T('🎂 What one cake needs', '🎂 एक केक में कितना लगता है') }), h('span', { className: 'soft', textContent: s.uses ? `${usesWords(s)}${s.flavours.length ? ` · ${s.flavours.map(flavourName).join(', ')}` : ''}` : T('Write it once, and your coming orders tell you how much to buy', 'एक बार लिखें, फिर आने वाले ऑर्डर बताएँगे कि कितना ख़रीदना है') }))),
    bought.length > 0 && h('section', { className: 'card' }, h('h3', { textContent: T('Bought before', 'पहले ख़रीदा') }), h('div', { className: 'lines' }, ...bought.slice(0, 8).map((e) => h('button', { type: 'button', onclick: () => go(() => entry(e.id)) }, h('span', { className: 'row' }, h('b', { textContent: amountOf(e.qty!, s.unit) }), h('b', { textContent: rupees(e.amount) })), h('span', { className: 'soft', textContent: [near(e.day), e.qty! > 0 && !['g', 'ml'].includes(s.unit) && T(`${rupees(Math.round(e.amount / e.qty!))} for 1 ${unitName(s.unit)}`, `1 ${unitName(s.unit)} ${rupees(Math.round(e.amount / e.qty!))} में`)].filter(Boolean).join(' · ') }))))),
    button(T('Change the name or the warning', 'नाम या चेतावनी बदलें'), () => go(() => stockEdit(s)), 'quiet'));
}
const boxName = (name: string) => { const box = cupcakesOf(name); return box ? T(box.name, box.nameHi) : name; };
const flavourName = (f: string) => { const x = [...cakeFlavours.map((c) => ({ en: c.name, hi: c.nameHi })), ...(all.settings.flavours ?? start.flavours)].find((c) => c.en === f); return x ? T(x.en, x.hi || x.en) : f; };
const usesWords = (s: Recipe) => { const [unit, by] = small(s.unit), n = amountOf(s.uses * by, unit); return byPiece(s.unit) ? T(`${n} for each cake`, `हर केक में ${n}`) : T(`${n} for a 1-pound cake`, `1 पाउंड के केक में ${n}`); };
/** One number per thing, and the flavours it goes into. The shopping list is worked out from this. */
function recipe(s: Recipe) {
  const [unit, by] = small(s.unit), uses = count(s.uses ? tidy(s.uses * by) : ''), names = [...new Set([...cakeFlavours.map((c) => c.name), ...(all.settings.flavours ?? start.flavours).map((f) => f.en), ...s.flavours])], chosen = new Set(s.flavours);
  const every = h('button', { type: 'button', textContent: T('Every cake', 'हर केक'), onclick: () => { chosen.clear(); paint(); } }), pills = names.map((f) => { const b = h('button', { type: 'button', textContent: flavourName(f), onclick: () => { if (!chosen.delete(f)) chosen.add(f); paint(); } }); b.dataset.flavour = f; return b; });
  const paint = () => { every.setAttribute('aria-pressed', String(!chosen.size)); pills.forEach((b) => b.setAttribute('aria-pressed', String(chosen.has(b.dataset.flavour!)))); }; paint();
  frame(s.name, home, h('section', { className: 'card' }, field(byPiece(s.unit) ? T(`How many for each cake? (${unitName(unit)})`, `हर केक में कितने? (${unitName(unit)})`) : T(`How much for a 1-pound cake? (${unitName(unit)})`, `1 पाउंड के केक में कितना? (${unitName(unit)})`), uses, byPiece(s.unit) ? T('Whatever the size of the cake.', 'केक छोटा हो या बड़ा।') : T('Your usual amount. A 2-pound cake is counted as double.', 'जितना आप आम तौर पर डालती हैं। 2 पाउंड का केक दोगुना गिना जाता है।')),
      h('div', { className: 'field' }, h('b', { textContent: T('In which cakes?', 'किन केक में?') }), h('div', { className: 'pills wrap', role: 'group', ariaLabel: T('In which cakes?', 'किन केक में?') }, every, ...pills)),
      button(T('Save', 'सेव करें'), async () => { await save('stock', { ...s, uses: tidy(counted(uses, 0)) / by, flavours: [...chosen] }); close(); })));
}
function stockEdit(s?: Recipe, name = '', unit = 'kg') {
  const title = input(s?.name ?? name, { maxLength: 60 }), measure = pickOne(T('Measured in', 'किसमें नापते हैं'), s?.unit ?? unit, units.map(([u, en, hin]): [string, string] => [u, T(en, hin)])), have = count(), low = count(s ? tidy(s.low) : '');
  frame(s ? s.name : T('Add to stock', 'सामान जोड़ें'), home, h('section', { className: 'card' }, field(T('Name', 'नाम'), title), measure.row, !s && field(T('How much do you have now?', 'अभी कितना है?'), have), field(T('Tell me when only this much is left', 'इतना बचे तो बताना'), low, T('Empty means: only when it is finished.', 'ख़ाली छोड़ें तो: ख़त्म होने पर ही।')),
      button(T('Save', 'सेव करें'), async () => { await save('stock', { ...(s && { id: s.id, flavours: s.flavours, uses: measure.get() === s.unit ? s.uses : 0 }), name: title.value, unit: measure.get(), qty: s ? s.qty : counted(have, 0), low: counted(low, 0) }); close(); })),
    s && button(T('Remove from stock', 'सामान से हटाएँ'), async () => { if (sure(T('Remove this? What you spent on it stays in Money.', 'इसे हटाएँ? इस पर किया ख़र्च “पैसा” में रहेगा।'))) { await save('stock-delete', { id: s.id }, T('Removed', 'हटा दिया')); close(); } }, 'quiet'));
}

/* ---------- cakes and menu ---------- */
let kind: 'cake' | 'menu' = 'cake';
type Entry = Item & { src: string; builtIn: boolean };
/** The cakes built into the site and the ones she added, as one list. */
function cakeList(): Entry[] {
  const mine = new Map(all.items.filter((i) => i.kind === 'cake').map((i) => [i.id, i])), src = (i: Item, or = '') => (i.photo ? `/photo/${i.photo}` : or);
  return [...[...mine.values()].filter((i) => !start.cakes.some((c) => c.id === i.id)).map((i) => ({ ...i, src: src(i), builtIn: false })), ...start.cakes.map((c) => { const i = mine.get(c.id) ?? { kind: 'cake' as const, about: '', about_hi: '', price: null, unit: '', photo: '', hidden: 0, ...c }; return { ...i, src: src(i, c.src), builtIn: true }; })];
}
type Section = { id: string; name: string; hi: string; own: boolean; hidden: boolean };
function sectionList(): Section[] {
  const { names = {}, hidden = [], added = [] } = all.settings.sections ?? {};
  return [...start.categories.map((c) => ({ ...c, own: false })), ...added.map((id) => ({ id, name: '', hi: '', own: true }))].map((c) => ({ ...c, ...(names[c.id] ?? {}), hidden: hidden.includes(c.id) }));
}
const occasionList = (): [string, string][] => [...occasions.filter((o) => o !== 'Other').map((o): [string, string] => [o, word(o)]), ['', T('Everyday treat', 'रोज़ की मिठास')]];
const sectionChoices = () => sectionList().filter((c) => !c.hidden).map((c): [string, string] => [c.id, T(c.name, c.hi || c.name)]);
const blank = (): Entry => ({ id: '', kind, category: '', name: '', name_hi: '', about: '', about_hi: '', price: null, unit: '', photo: '', home: 1, hidden: 0, src: '', builtIn: false });
/** Cake prices first: that is what changes most. */
let pricesOpen = true;
const cakeTabs = (now: string) => h('div', { className: 'pills wrap' }, ...([['price', T('Prices', 'क़ीमत')], ['cake', T('Photos', 'फ़ोटो')], ['menu', T('Other items', 'बाक़ी चीज़ें')]] as const).map(([k, name]) => { const b = h('button', { type: 'button', textContent: name, onclick: () => { pricesOpen = k === 'price'; if (k !== 'price') kind = k; cakes(); } }); b.setAttribute('aria-pressed', String(k === now)); return b; }));
function cakePrices() {
  const off = all.settings.cakesOff ?? [], list = priced(all.settings.cakePrices);
  const row = (c: { name: string; nameHi: string }, costs: string, open: () => void) => {
    const on = !off.includes(c.name), name = T(c.name, c.nameHi), flip = h('button', { type: 'button', className: 'flip', role: 'switch', ariaLabel: T(`${name}: available`, `${name}: उपलब्ध`), onclick: async () => { const at = scrollY; try { await save('settings', { cakesOff: on ? [...off, c.name] : off.filter((x) => x !== c.name) }, on ? T(`${name} is off on the website`, `${name} वेबसाइट पर बंद है`) : T(`${name} is back on the website`, `${name} वेबसाइट पर वापस है`)); cakePrices(); scrollTo(0, at); } catch (e) { toast((e as Error).message, true); } } });
    flip.setAttribute('aria-checked', String(on));
    return h('div', { className: `price-row${on ? '' : ' off'}` }, h('button', { type: 'button', onclick: () => go(open) }, h('b', { textContent: name }), h('span', { className: 'soft', textContent: on ? costs : T('Not available now', 'अभी उपलब्ध नहीं') })), flip);
  };
  frame(T('Cakes & menu', 'केक और मेन्यू'), null, cakeTabs('price'), h('p', { className: 'soft', textContent: T('Tap a cake to change its prices or description. Use the switch when you cannot make a flavour; customers cannot order it until you switch it on again.', 'क़ीमत बदलने के लिए या जानकारी बदलने के लिए केक दबाएँ। कोई फ़्लेवर न बना सकें तो स्विच बंद करें; चालू करने तक ग्राहक उसे नहीं मँगा सकेंगे।') }),
    off.length > 0 && h('p', { className: 'tag new', textContent: T(`${off.length} switched off now`, `${off.length} अभी बंद`) }),
    h('section', { className: 'card lines' }, ...list.map((c) => row(c, `${c.prices.map((p) => rupees(p.rupees)).join(' · ')} · ${T('Bento', 'बेंटो')} ${rupees(c.bento)}`, () => cakePrice(c.name)))),
    h('h2', { textContent: T('Cupcakes, box of 6', 'कपकेक, 6 का बॉक्स') }), h('section', { className: 'card lines' }, ...cupcakeBoxes.map((c) => row(c, rupees(boxCost(c)), () => cupcakePrice(c.name)))));
}
const boxCost = (c: (typeof cupcakeBoxes)[number]) => priced(all.settings.cakePrices).find((x) => x.name === c.flavour)!.cupcakes!;
function cupcakePrice(name: string) {
  const c = cupcakeBoxes.find((x) => x.name === name)!, box = cash(boxCost(c));
  const keep = async (n: number) => { await save('settings', { cakePrices: { ...all.settings.cakePrices, [name]: [n] } }, T('New price is on the website', 'नई क़ीमत वेबसाइट पर है')); close(); };
  frame(T(c.name, c.nameHi), home, h('section', { className: 'card' }, field(T('Box of 6 (₹)', '6 का बॉक्स (₹)'), box), button(T('Save price', 'क़ीमत सेव करें'), () => { const n = amount(box); if (!n) throw new Error(T('Write the price.', 'क़ीमत लिखें।')); return keep(n); })),
    h('p', { className: 'soft', textContent: T('Orders already placed keep their old price.', 'पहले आ चुके ऑर्डर की क़ीमत नहीं बदलेगी।') }), boxCost(c) !== c.rupees && button(T(`Go back to ${rupees(c.rupees)}`, `वापस ${rupees(c.rupees)} करें`), () => keep(c.rupees), 'quiet'));
}
function cakePrice(name: string) {
  const c = priced(all.settings.cakePrices).find((x) => x.name === name)!, first = cakeCatalogue.find((x) => x.name === name)!, boxes = c.prices.map((p) => cash(p.rupees)), small = cash(c.bento);
  const keep = async (prices: number[]) => { await save('settings', { cakePrices: { ...all.settings.cakePrices, [name]: prices } }, T('New price is on the website', 'नई क़ीमत वेबसाइट पर है')); close(); };
  const list = [...first.prices.map((p) => p.rupees), first.bento], now = [...c.prices.map((p) => p.rupees), c.bento];
  const w = wordsOf(name, all.settings.cakeAbout), area = (value: string, lang = 'en') => h('textarea', { rows: 4, maxLength: 400, value, lang }), line = input(w.line, { maxLength: 80 }), about = area(w.about), lineHi = input(w.lineHi, { maxLength: 80, lang: 'hi' }), aboutHi = area(w.aboutHi, 'hi');
  const keepWords = async () => {
    if (!line.value.trim() || !about.value.trim()) throw new Error(T('Write the short line and the description.', 'छोटी लाइन और जानकारी लिखें।'));
    // New English with the old Hindi beside it would tell Hindi readers something else, so then they see the English.
    const pair = (en: string, was: string, hindi: string, hindiWas: string) => (en.trim() !== was && hindi.trim() === hindiWas ? '' : hindi.trim());
    await save('settings', { cakeAbout: { ...all.settings.cakeAbout, [name]: { line: line.value.trim(), about: about.value.trim(), lineHi: pair(line.value, w.line, lineHi.value, w.lineHi), aboutHi: pair(about.value, w.about, aboutHi.value, w.aboutHi) } } }, T('New description is on the website', 'नई जानकारी वेबसाइट पर है')); close();
  };
  frame(T(c.name, c.nameHi), home, h('section', { className: 'card' }, ...boxes.map((box, i) => field(T(`${i + 1} pound (₹)`, `${i + 1} पाउंड (₹)`), box)), field(T('Bento cake, 250-300 g (₹)', 'बेंटो केक, 250-300 ग्राम (₹)'), small),
    button(T('Save prices', 'क़ीमत सेव करें'), () => {
      const p = [...boxes, small].map((x) => amount(x) ?? 0); if (p.some((n) => !n)) throw new Error(T('Write all four prices.', 'चारों क़ीमतें लिखें।'));
      if ((p[1]! <= p[0]! || p[2]! <= p[1]! || p[3]! >= p[0]!) && !sure(T('A bigger cake costs the same or less than a smaller one. Save it anyway?', 'बड़े केक की क़ीमत छोटे के बराबर या कम है। फिर भी सेव करें?'))) return;
      return keep(p);
    })),
    h('p', { className: 'soft', textContent: T('Orders already placed keep their old price.', 'पहले आ चुके ऑर्डर की क़ीमत नहीं बदलेगी।') }),
    now.some((n, i) => n !== list[i]) && button(T(`Go back to ${list.slice(0, 3).map(rupees).join(', ')} and Bento ${rupees(list[3]!)}`, `वापस ${list.slice(0, 3).map(rupees).join(', ')} और बेंटो ${rupees(list[3]!)} करें`), () => keep(list), 'quiet'),
    h('section', { className: 'card' }, h('h2', { textContent: T('What is in it', 'इसमें क्या है') }), h('p', { className: 'soft', textContent: T('Customers read this before they order, so keep it true to your recipe.', 'ग्राहक ऑर्डर से पहले यह पढ़ते हैं, इसलिए यह आपकी रेसिपी के अनुसार हो।') }), field(T('Short line, under the name', 'नाम के नीचे की छोटी लाइन'), line), field(T('Description, on the cake page', 'केक के पेज पर जानकारी'), about),
      h('details', {}, h('summary', { textContent: T('Hindi words', 'हिन्दी में') }), h('p', { className: 'soft', textContent: T('If you change only the English, Hindi pages show your English words.', 'सिर्फ़ अंग्रेज़ी बदलेंगी तो हिन्दी पेज पर भी अंग्रेज़ी दिखेगी।') }), field(T('Short line in Hindi', 'हिन्दी में छोटी लाइन'), lineHi), field(T('Description in Hindi', 'हिन्दी में जानकारी'), aboutHi)),
      button(T('Save description', 'जानकारी सेव करें'), keepWords)));
}
function cakes() {
  if (pricesOpen) return cakePrices();
  const every: Entry[] = kind === 'cake' ? cakeList() : all.items.filter((i) => i.kind === 'menu').map((i) => ({ ...i, src: i.photo ? `/photo/${i.photo}` : '', builtIn: false })), list = every.filter((i) => i.hidden !== 2), gone = every.length - list.length;
  const under = (i: Entry) => (kind === 'cake' ? word(i.category) || T('Everyday treat', 'रोज़ की मिठास') : (() => { const c = sectionList().find((x) => x.id === i.category); return c ? T(c.name, c.hi || c.name) : ''; })());
  frame(T('Cakes & menu', 'केक और मेन्यू'), null, cakeTabs(kind),
    h('p', { className: 'soft', textContent: kind === 'cake' ? T('These are the photos on “Our cakes”. Tap one to change it.', 'ये फ़ोटो “हमारे केक” पर दिखती हैं। बदलने के लिए दबाएँ।') : T('Add things people can order, with a price if you like. They appear on the Menu page.', 'जो लोग मँगा सकते हैं वह जोड़ें, चाहें तो क़ीमत भी। ये मेन्यू पेज पर दिखेंगे।') }),
    button(kind === 'cake' ? T('+ Add a new cake', '+ नया केक जोड़ें') : T('+ Add to the menu', '+ मेन्यू में जोड़ें'), () => go(() => edit(blank()))),
    kind === 'menu' && button(T('Menu sections (Cakes, Brownies…)', 'मेन्यू के हिस्से (केक, ब्राउनी…)'), () => go(sectionsPage), 'btn second wide'),
    h('div', { className: 'tiles' }, ...list.map((i) => h('button', { type: 'button', className: `card${i.hidden ? ' off' : ''}`, onclick: () => go(() => edit(i)) }, i.src ? h('img', { src: i.src, alt: '', loading: 'lazy' }) : h('span', { className: 'none', textContent: '🧁' }), h('b', { textContent: T(i.name, i.name_hi || i.name) }), h('span', { className: 'soft', textContent: i.hidden ? T('Hidden', 'छिपा हुआ') : [under(i), i.price ? rupees(i.price) : ''].filter(Boolean).join(' · ') })))),
    gone > 0 && button(T(`🗑️ Bin (${gone})`, `🗑️ हटाए हुए (${gone})`), () => go(() => bin(every.filter((i) => i.hidden === 2))), 'quiet'));
}
const itemBody = ({ src: _src, builtIn: _builtIn, ...i }: Entry) => i;
function bin(list: Entry[]) {
  frame(T('Bin', 'हटाए हुए'), home, h('p', { className: 'soft', textContent: T('These are not on the website. You can bring them back any time.', 'ये वेबसाइट पर नहीं हैं। कभी भी वापस ला सकते हैं।') }), ...list.map((i) => h('section', { className: 'card' }, h('div', { className: 'row' }, h('h3', { textContent: T(i.name, i.name_hi || i.name) }), Boolean(i.src) && h('img', { className: 'thumb', src: i.src, alt: '' })), h('div', { className: 'two-up' }, button(T('Bring back', 'वापस लाएँ'), async () => { await save('item', { ...itemBody(i), hidden: 0 }, T('It is back on the website', 'वेबसाइट पर वापस आ गया')); close(); }, 'btn'), !i.builtIn && button(T('Delete for ever', 'हमेशा के लिए मिटाएँ'), async () => { if (sure(T('This cannot be undone. Delete it?', 'यह वापस नहीं होगा। मिटाएँ?'))) { await save('item-delete', { id: i.id }, T('Deleted', 'मिटा दिया')); close(); } }, 'quiet')))));
}
function sectionsPage() {
  frame(T('Menu sections', 'मेन्यू के हिस्से'), home, h('p', { className: 'soft', textContent: T('Tap a section to change its name or picture, or to take it off the website.', 'नाम या तस्वीर बदलने या वेबसाइट से हटाने के लिए दबाएँ।') }), button(T('+ Add a new section', '+ नया हिस्सा जोड़ें'), () => go(() => section({ id: '', name: '', hi: '', own: true, hidden: false }))),
    ...sectionList().map((c) => h('button', { type: 'button', className: `card${c.hidden ? ' off' : ''}`, onclick: () => go(() => section(c)) }, h('div', { className: 'row' }, h('h3', { textContent: T(c.name, c.hi || c.name) }), h('span', { className: 'soft', textContent: c.hidden ? T('Off', 'बंद') : T(`${all.items.filter((i) => i.kind === 'menu' && i.category === c.id && !i.hidden).length} items`, `${all.items.filter((i) => i.kind === 'menu' && i.category === c.id && !i.hidden).length} चीज़ें`) })))));
}
function section(c: Section) {
  const pics = all.settings.pictures ?? {}, now = all.settings.sections ?? {}, old = c.id ? pics[`menu-${c.id}`] ?? '' : '', pic = photoPicker(old ? `/photo/${old}` : ''), name = input(c.name, { maxLength: 40 }), hin = input(c.hi, { maxLength: 40, lang: 'hi' });
  const hide = (on: boolean) => keep({ sections: { ...now, hidden: on ? [...(now.hidden ?? []), c.id] : (now.hidden ?? []).filter((x) => x !== c.id) } });
  frame(c.id ? T(c.name, c.hi || c.name) : T('New section', 'नया हिस्सा'), home, pic.row, !old && Boolean(c.id) && h('p', { className: 'soft', textContent: T('It uses the original picture now. Add a photo to change it.', 'अभी पहले वाली तस्वीर लगी है। बदलने के लिए फ़ोटो जोड़ें।') }), h('section', { className: 'card' }, field(T('Name', 'नाम'), name), field(T('Name in Hindi', 'हिन्दी में नाम'), hin)),
    button(T('Save', 'सेव करें'), async () => {
      if (!name.value.trim()) throw new Error(T('Write a name.', 'नाम लिखें।'));
      const photo = await pic.upload(old), id = c.id || `own-${Date.now().toString(36)}`;
      if (!photo && c.own) throw new Error(T('Add a photo first.', 'पहले फ़ोटो जोड़ें।'));
      await keep({ sections: { ...now, names: { ...now.names, [id]: { name: name.value.trim(), hi: hin.value.trim() } }, added: c.id ? now.added ?? [] : [...(now.added ?? []), id] }, ...(photo && { pictures: { ...pics, [`menu-${id}`]: photo } }) });
    }),
    Boolean(old) && !c.own && button(T('Bring back the original picture', 'पहले वाली तस्वीर वापस लाएँ'), () => keep({ pictures: Object.fromEntries(Object.entries(pics).filter(([k]) => k !== `menu-${c.id}`)) }), 'quiet'),
    Boolean(c.id) && button(c.hidden ? T('Put back on the website', 'वेबसाइट पर वापस लाएँ') : T('Take off the website', 'वेबसाइट से हटाएँ'), () => hide(!c.hidden), 'btn second wide'),
    Boolean(c.id) && c.own && button(T('Delete this section', 'यह हिस्सा मिटाएँ'), async () => {
      if (all.items.some((i) => i.kind === 'menu' && i.category === c.id)) throw new Error(T('Move or delete the items in this section first.', 'पहले इस हिस्से की चीज़ें हटाएँ या दूसरी जगह रखें।'));
      if (sure(T('Delete this section?', 'यह हिस्सा मिटाएँ?'))) { const { [c.id]: _gone, ...names } = now.names ?? {}; await keep({ sections: { names, hidden: (now.hidden ?? []).filter((x) => x !== c.id), added: (now.added ?? []).filter((x) => x !== c.id) }, pictures: Object.fromEntries(Object.entries(pics).filter(([k]) => k !== `menu-${c.id}`)) }); }
    }, 'quiet'));
}
function edit(i: Entry) {
  const cake = i.kind === 'cake', pic = photoPicker(i.src), name = input(i.name, { maxLength: 80 }), nameHi = input(i.name_hi, { maxLength: 80, lang: 'hi' }), about = h('textarea', { rows: 3, maxLength: 400, value: i.about }), aboutHi = h('textarea', { rows: 3, maxLength: 400, value: i.about_hi, lang: 'hi' }), price = cash(i.price), unit = input(i.unit, { maxLength: 40, placeholder: T('1 kg, 1 piece, box of 6', '1 kg, 1 पीस, 6 का डिब्बा') });
  const fresh = !i.id, group = pickOne(cake ? T('What is it for?', 'यह किसके लिए है?') : T('Which part of the menu?', 'मेन्यू के किस हिस्से में?'), fresh ? null : i.category, cake ? occasionList() : sectionChoices());
  const also = choose('', [['', T('No, only the photo', 'नहीं, सिर्फ़ फ़ोटो')], ...sectionChoices()]);
  const hide = tick(T('Hide from the website', 'वेबसाइट से छिपाएँ'), i.hidden);
  const store = async () => {
    if (!name.value.trim()) throw new Error(T('Write a name.', 'नाम लिखें।'));
    const where = group.get();
    if (where === null) throw new Error(T('Choose where it goes first.', 'पहले चुनें कि यह कहाँ जाएगा।'));
    if (!cake && !sectionList().some((c) => c.id === where)) throw new Error(T('Choose where it goes first.', 'पहले चुनें कि यह कहाँ जाएगा।'));
    const photo = await pic.upload(i.photo);
    if (cake && !photo && !i.builtIn) throw new Error(T('Add a photo first.', 'पहले फ़ोटो जोड़ें।'));
    const body = { id: i.id, kind: i.kind, category: where, name: name.value, name_hi: nameHi.value, about: about.value, about_hi: aboutHi.value, price: amount(price), unit: unit.value, photo, home: i.home, hidden: hide.box.checked ? 1 : 0 };
    if (fresh && also.value) await send('item', { ...body, kind: 'menu', category: also.value });
    await save('item', body, hide.box.checked ? T('Saved, but hidden from the website.', 'सेव हो गया, पर वेबसाइट से छिपा है।') : T('Saved. It is on the website now.', 'सेव हो गया। अब वेबसाइट पर है।'));
  };
  const share = async () => {
    const caption = [name.value, about.value, T('Order on WhatsApp: 62022 07689', 'WhatsApp पर ऑर्डर करें: 62022 07689'), location.origin, '#DessertDelights #Naugachhia #EgglessCake'].filter(Boolean).join('\n');
    await navigator.clipboard?.writeText(caption).catch(() => {});
    const blob = await (await fetch(i.src)).blob(), files = [new File([blob], `cake.${blob.type.split('/')[1]}`, { type: blob.type })];
    toast(T('Caption copied. Paste it in Instagram.', 'कैप्शन कॉपी हो गया। इंस्टाग्राम में पेस्ट करें।'));
    if (navigator.canShare?.({ files })) await navigator.share({ files }).catch(() => {}); else throw new Error(T('Open this page on your phone to share.', 'शेयर करने के लिए इसे फ़ोन पर खोलें।'));
  };
  frame(i.name ? T(i.name, i.name_hi || i.name) : cake ? T('New cake', 'नया केक') : T('New menu item', 'नई चीज़'), home, pic.row, h('section', { className: 'card' }, group.row), h('section', { className: 'card' }, field(T('Name', 'नाम'), name), field(T('Description (optional)', 'जानकारी (ज़रूरी नहीं)'), about), h('div', { className: 'two-up' }, field(T('Price (₹, optional)', 'क़ीमत (₹, ज़रूरी नहीं)'), price), field(T('For how much', 'कितने के लिए'), unit)),
    h('details', {}, h('summary', { textContent: T('Add Hindi words', 'हिन्दी में भी लिखें') }), field(T('Name in Hindi', 'हिन्दी में नाम'), nameHi), field(T('Description in Hindi', 'हिन्दी में जानकारी'), aboutHi)), cake && fresh && field(T('Also add it to the menu?', 'मेन्यू में भी जोड़ें?'), also), hide.row),
    button(T('Save', 'सेव करें'), async () => { await store(); close(); }), Boolean(i.src) && button(T('Share this photo on Instagram', 'यह फ़ोटो इंस्टाग्राम पर डालें'), share, 'btn second wide'),
    !fresh && button(T('Delete', 'हटाएँ'), async () => { if (sure(T('Take this off the website? You can bring it back from the bin.', 'इसे वेबसाइट से हटाएँ? बाद में वापस ला सकते हैं।'))) { await save('item', { ...itemBody(i), hidden: 2 }, T('Moved to the bin', 'हटा दिया')); close(); } }, 'quiet'),
    i.builtIn && all.items.some((x) => x.id === i.id) && button(T('Undo all my changes to this cake', 'इस केक के सारे बदलाव वापस लें'), async () => { if (sure(T('Go back to the original?', 'पहले जैसा कर दें?'))) { await save('item-delete', { id: i.id }); close(); } }, 'quiet'));
}

/* ---------- website ---------- */
const festivalNow = () => { const f = festivalFor(all.today, all.settings.festival); return f ? T(`Showing now: ${f.en}`, `अभी दिख रहा है: ${f.hi}`) : all.settings.festival === 'off' ? T('Off', 'बंद') : T('None today', 'आज कोई नहीं'); };
const shortFestival = (f: { en: string; hi: string }) => T(f.en.replace(/^(Happy|Merry) /, ''), f.hi.replace(/ (की शुभकामनाएँ|मुबारक)$/, ''));
/** Any look, on any day, with one tap to undo it. */
function festive() {
  const c = all.settings.festival ?? 'auto', byHand = typeof c === 'object' && c.until >= all.today, now = festivalFor(all.today, c), week = new Date(Date.parse(all.today) + 6 * 86_400_000).toISOString().slice(0, 10);
  const set = async (festival: Choice, done: string) => { await save('settings', { festival }, done); festive(); };
  const pick = pickOne(T('Choose a look', 'सजावट चुनें'), byHand ? c.id : null, festivals.map((f): [string, string] => [f.id, shortFestival(f)])), until = input(byHand ? c.until : week, { type: 'date', min: all.today });
  const chosen = () => { const id = pick.get(); if (!id) throw new Error(T('Choose a look first.', 'पहले सजावट चुनें।')); return id; };
  const next = [0, 1].flatMap((y) => festivals.flatMap((f) => festivalDates(f, Number(all.today.slice(0, 4)) + y).map(([from, to]) => ({ f, from, to })))).filter((x) => x.from > all.today && x.f !== now).sort((a, b) => a.from.localeCompare(b.from)).slice(0, 5);
  frame(T('Festival look', 'त्योहार की सजावट'), home,
    h('section', { className: 'card' }, h('h2', { textContent: now ? T(`Showing now: ${shortFestival(now)}`, `अभी दिख रहा है: ${shortFestival(now)}`) : T('No decoration right now', 'अभी कोई सजावट नहीं') }),
      h('p', { textContent: byHand ? T(`You chose this. It comes down after ${near(c.until)}.`, `यह आपने चुना है। ${near(c.until)} के बाद हट जाएगा।`) : c === 'off' ? T('You have switched decorations off.', 'आपने सजावट बंद की हुई है।') : T('The website decorates itself for each festival, then goes back to normal.', 'वेबसाइट हर त्योहार पर अपने आप सजती है, फिर पहले जैसी हो जाती है।') }),
      (byHand || c === 'off') && button(T('↩ Undo: go back to automatic', '↩ वापस: अपने आप वाली सजावट'), () => set('auto', T('Back to automatic', 'फिर से अपने आप'))), c !== 'off' && button(T('Switch decorations off', 'सजावट बंद करें'), () => set('off', T('Decorations are off', 'सजावट बंद हो गई')), 'btn second wide')),
    h('section', { className: 'card' }, h('h2', { textContent: T('Show one today', 'आज कोई सजावट दिखाएँ') }), pick.row, field(T('Last day to show it', 'कब तक दिखे'), until),
      button(T('Show it now', 'अभी दिखाएँ'), () => { const id = chosen(); if (!until.value || until.value < all.today) throw new Error(T('Choose the last day.', 'आख़िरी दिन चुनें।')); return set({ id, until: until.value }, T('It is on the homepage', 'होमपेज पर लग गई')); }), button(T('See it first', 'पहले देख लें'), () => { open(`${hi ? '/hi' : ''}/?look=${chosen()}`, '_blank'); }, 'btn second wide')),
    h('section', { className: 'card' }, h('h2', { textContent: T('Coming up by itself', 'अपने आप आने वाली') }), ...next.map(({ f, from, to }) => h('div', { className: 'row' }, h('span', { textContent: shortFestival(f) }), h('span', { className: 'soft', textContent: `${near(from)} – ${near(to)}` })))));
}
function sizeGuide() {
  const box = input(all.settings.perKg ?? 10, { inputMode: 'numeric', maxLength: 2 });
  frame(T('Cake size guide', 'केक साइज़ गाइड'), home, h('p', { className: 'soft', textContent: T('The cake form uses this to suggest a weight. Customers are told it is a rough guide.', 'केक फ़ॉर्म इसी से वज़न सुझाता है। ग्राहक को बताया जाता है कि यह अंदाज़ा है।') }), h('section', { className: 'card' }, field(T('How many people does 1 kg serve?', '1 किलो केक कितने लोगों के लिए होता है?'), box)), button(T('Save', 'सेव करें'), async () => { await save('settings', { perKg: Number(box.value) }); close(); }));
}
function stories() {
  const now = all.settings.stories ?? [], idea = photoPicker(''), cake = photoPicker(''), title = input('', { maxLength: 60 }), hin = input('', { maxLength: 60, lang: 'hi' });
  frame(T('From idea to cake', 'आइडिया से केक तक'), home, h('p', { className: 'soft', textContent: T('Show a drawing or photo a customer sent, beside the cake you made. Ask the customer first. The homepage shows this part once you add one.', 'ग्राहक का भेजा चित्र या फ़ोटो, और आपका बनाया केक साथ में दिखाएँ। पहले ग्राहक से पूछ लें। एक जोड़ते ही यह होमपेज पर दिखने लगेगा।') }),
    ...now.map((x, i) => h('section', { className: 'card' }, h('div', { className: 'two-up' }, ...[x.before, x.after].map((id) => h('img', { src: `/photo/${id}`, alt: '', style: 'width:100%;border-radius:14px' }))), h('div', { className: 'row' }, h('b', { textContent: T(x.title, x.hi || x.title) }), button(T('Remove', 'हटाएँ'), async () => { if (!sure(T('Take this off the website?', 'इसे वेबसाइट से हटाएँ?'))) return; await save('settings', { stories: now.filter((_, n) => n !== i) }); stories(); }, 'quiet')))),
    now.length < 6 ? h('section', { className: 'card' }, h('h3', { textContent: T('1. What the customer sent', '1. ग्राहक ने क्या भेजा') }), idea.row, h('h3', { textContent: T('2. The cake you made', '2. आपका बनाया केक') }), cake.row, field(T('Name', 'नाम'), title, T('For example: Farm birthday cake', 'जैसे: Farm birthday cake')), field(T('Name in Hindi (optional)', 'हिन्दी में नाम (ज़रूरी नहीं)'), hin),
      button(T('Add to the website', 'वेबसाइट पर जोड़ें'), async () => { if (!title.value.trim()) throw new Error(T('Write a name.', 'नाम लिखें।')); if (!idea.has() || !cake.has()) throw new Error(T('Add both photos.', 'दोनों फ़ोटो जोड़ें।')); await save('settings', { stories: [{ before: await idea.upload(''), after: await cake.upload(''), title: title.value.trim(), hi: hin.value.trim() }, ...now] }); stories(); })) : h('p', { className: 'tag new', textContent: T('Six is the most. Remove one to add another.', 'ज़्यादा से ज़्यादा छह। नया जोड़ने के लिए एक हटाएँ।') }));
}
/** Everything that is not needed every hour, in three short lists. */
const couponWords = (c: Coupon, en = !hi) => { const less = c.kind === 'percent' ? `${c.value}%` : rupees(c.value); return en ? `${less} off${c.min ? ` on orders of ${rupees(c.min)} or more` : ''}` : `${c.min ? `${rupees(c.min)} या उससे बड़े ऑर्डर पर ` : ''}${less} की छूट`; };
const couponsNow = () => { const n = (all.settings.coupons ?? []).filter((c) => isLive(c, all.today)).length; return n ? T(`${n} working now`, `${n} चालू`) : T('Give discounts with a code', 'कोड से छूट दें'); };
function coupons() {
  const list = all.settings.coupons ?? [], uses = (c: Coupon) => all.orders.filter((o) => o.details.coupon === c.code && o.status !== 'cancelled').length;
  frame(T('Coupons', 'कूपन'), home, h('p', { className: 'soft', textContent: T('Customers type the code in the cart. The coupon box shows on the website only while a coupon is working.', 'ग्राहक कार्ट में कोड लिखते हैं। कूपन का खाना वेबसाइट पर तभी दिखता है जब कोई कूपन चालू हो।') }),
    button(T('+ New coupon', '+ नया कूपन'), () => go(() => couponEdit())),
    list.length > 0 && h('section', { className: 'card lines' }, ...list.map((c) => h('button', { type: 'button', onclick: () => go(() => couponEdit(c)) }, h('span', { className: 'row' }, h('b', { textContent: c.code }), h('span', { className: `tag ${isLive(c, all.today) ? 'ready' : 'done'}`, textContent: isLive(c, all.today) ? T('Working', 'चालू') : c.on ? T('Ended', 'ख़त्म') : T('Off', 'बंद') })), h('span', { className: 'soft', textContent: [couponWords(c), c.until && T(`until ${near(c.until)}`, `${near(c.until)} तक`), T(`used ${uses(c)} times`, `${uses(c)} बार इस्तेमाल`)].filter(Boolean).join(' · ') })))));
}
function couponEdit(c?: Coupon) {
  const code = input(c?.code, { maxLength: 16, autocapitalize: 'characters', autocomplete: 'off' }), kind = pickOne(T('What kind?', 'कैसी छूट?'), c?.kind ?? 'percent', [['percent', T('Percent (%)', 'प्रतिशत (%)')], ['rupees', T('Rupees (₹)', 'रुपये (₹)')]]), value = cash(c?.value), min = cash(c?.min || null), until = input(c?.until, { type: 'date', min: all.today }), once = tick(T('Each customer can use it only once', 'हर ग्राहक एक ही बार इस्तेमाल कर सके'), c?.once ?? true), on = tick(T('Working now', 'अभी चालू'), c?.on ?? true);
  const others = (all.settings.coupons ?? []).filter((x) => x.code !== c?.code), now = c && isLive(c, all.today);
  frame(c ? c.code : T('New coupon', 'नया कूपन'), home, h('section', { className: 'card' }, field(T('Code', 'कोड'), code, T('Letters and numbers, like SWEET10', 'अंग्रेज़ी अक्षर और अंक, जैसे SWEET10')), kind.row, field(T('How much off?', 'कितनी छूट?'), value), field(T('Smallest order (₹, optional)', 'कम से कम कितने का ऑर्डर (₹, ज़रूरी नहीं)'), min), field(T('Last day (optional)', 'आख़िरी दिन (ज़रूरी नहीं)'), until), once.row, on.row,
    button(T('Save coupon', 'कूपन सेव करें'), async () => {
      const made: Coupon = { code: cleanCode(code.value), kind: kind.get() as Coupon['kind'], value: amount(value) ?? 0, min: amount(min) ?? 0, until: until.value, once: once.box.checked, on: on.box.checked };
      if (made.code.length < 3) throw new Error(T('Write a code of at least 3 letters or numbers.', 'कम से कम 3 अक्षर या अंक का कोड लिखें।'));
      if (others.some((x) => x.code === made.code)) throw new Error(T('You already have this code. Choose another.', 'यह कोड पहले से है। दूसरा चुनें।'));
      if (!made.value || (made.kind === 'percent' && made.value > 90)) throw new Error(T('Write how much off. Percent can be 1 to 90.', 'कितनी छूट है, लिखें। प्रतिशत 1 से 90 तक हो सकता है।'));
      await save('settings', { coupons: [made, ...others] }, T('Coupon saved', 'कूपन सेव हो गया')); close();
    })),
    now && h('a', { className: 'btn second wide', href: `https://wa.me/?text=${encodeURIComponent(`A little treat from Dessert Delights 🎂\n\n*${couponWords(c, true)}* with the code *${c.code}*${c.until ? `\nValid until ${niceDate(c.until)}` : ''}\n\nChoose your cake and type the code in your cart:\n${location.origin}/`)}`, textContent: T('Share on WhatsApp', 'WhatsApp पर भेजें') }),
    c && button(T('Delete this coupon', 'यह कूपन मिटाएँ'), async () => { if (!sure(T('Delete this coupon? Orders that used it keep their discount.', 'यह कूपन मिटाएँ? जिन ऑर्डर में लगा है उनकी छूट बनी रहेगी।'))) return; await save('settings', { coupons: others }, T('Deleted', 'मिटा दिया')); close(); }, 'quiet'));
}
function morePage() {
  const waiting = [...all.reviews, ...all.productReviews].filter((r) => !r.shown).length;
  type Line = [string, string, () => void];
  const list = (title: string, lines: Line[], ...rest: Child[]) => [h('h2', { className: 'when', textContent: title }), h('section', { className: 'card lines' }, ...lines.map(([name, about, open]) => h('button', { type: 'button', onclick: () => go(open) }, h('b', { textContent: name }), h('span', { className: 'soft', textContent: about }))), ...rest)];
  const language = h('button', { type: 'button', onclick: () => { hi = !hi; localStorage.setItem('dd-admin-hi', hi ? '1' : '0'); document.documentElement.lang = hi ? 'hi' : 'en-IN'; void rememberLang(); home(); } }, h('b', { textContent: T('🌐 हिन्दी में देखें', '🌐 See in English') }), h('span', { className: 'soft', textContent: T('Change this app to Hindi', 'ऐप को अंग्रेज़ी में बदलें') }));
  frame(T('More', 'और'), null,
    ...list(T('Running the bakery', 'बेकरी चलाना'), [[T('📅 Calendar', '📅 कैलेंडर'), T('Close a full day, set your day off', 'भरा हुआ दिन बंद करें, छुट्टी चुनें'), calendar], [T('👥 Customers', '👥 ग्राहक'), T('Numbers, past orders, celebrations coming up', 'नंबर, पुराने ऑर्डर, आने वाले ख़ास दिन'), people], [T('💬 Ready replies', '💬 तैयार जवाब'), T('Location, timing and payment messages', 'पता, समय और भुगतान के मैसेज'), replies],
    [T('🏷️ Cake, Bento and cupcake prices', '🏷️ केक, बेंटो और कपकेक की क़ीमत'), T('Prices, descriptions, and flavours on or off', 'क़ीमत, जानकारी और फ़्लेवर चालू या बंद'), cakePrices], [T('🎟️ Coupons', '🎟️ कूपन'), couponsNow(), coupons], [T('⭐ Reviews', '⭐ रिव्यू'), waiting ? T(`${waiting} waiting for you`, `${waiting} आपके इंतज़ार में`) : T('Choose which ones to show', 'चुनें कौन-से दिखाने हैं'), reviews], [T('📊 What sells', '📊 क्या बिकता है'), T('Favourite flavours and occasions', 'पसंदीदा फ़्लेवर और मौक़े'), numbers]]),
    ...list(T('My website', 'मेरी वेबसाइट'), [[T('📢 Announcement', '📢 सूचना'), T('A line across the top, like “Closed on Monday”', 'सबसे ऊपर एक लाइन, जैसे “सोमवार को बंद”'), news],
    [T('🎉 Festival look', '🎉 त्योहार की सजावट'), festivalNow(), festive],
    [T('🖼️ Pictures', '🖼️ तस्वीरें'), T('Homepage, Shruti and menu pictures', 'होमपेज, श्रुति और मेन्यू की तस्वीरें'), pictures],
    [T('✏️ Words', '✏️ शब्द'), T('Titles, about Shruti, opening hours', 'शीर्षक, श्रुति के बारे में, समय'), words],
    [T('🍰 Flavours', '🍰 फ़्लेवर'), T('The choices in the cake form', 'केक फ़ॉर्म के विकल्प'), flavourList],
    [T('❓ Questions', '❓ सवाल-जवाब'), T('Change, add or delete answers', 'जवाब बदलें, जोड़ें या हटाएँ'), questions],
    [T('💡 From idea to cake', '💡 आइडिया से केक तक'), T('A customer’s idea beside your cake', 'ग्राहक का आइडिया और आपका केक साथ में'), stories],
    [T('⚖️ Cake size guide', '⚖️ केक साइज़ गाइड'), T(`1 kg is enough for ${all.settings.perKg ?? 10} people`, `1 किलो ${all.settings.perKg ?? 10} लोगों के लिए`), sizeGuide]],
      h('a', { href: '/', target: '_blank' }, h('b', { textContent: T('👀 See my website', '👀 मेरी वेबसाइट देखें') }), h('span', { className: 'soft', textContent: T('As customers see it', 'जैसी ग्राहक को दिखती है') }))),
    ...list(T('Settings and help', 'सेटिंग और मदद'), [[T('💳 UPI payment', '💳 UPI भुगतान'), all.settings.upi || T('Not set up yet', 'अभी सेट नहीं है'), payment],
    [T('🔔 Phone alerts', '🔔 फ़ोन पर सूचना'), alertsOn ? T('On', 'चालू') : T('Off', 'बंद'), alerts]], language,
      h('a', { href: '/admin/guide/' }, h('b', { textContent: T('📖 How to use this app', '📖 ऐप कैसे चलाएँ') }), h('span', { className: 'soft', textContent: T('One page with pictures', 'तस्वीरों के साथ एक पेज') })),
      h('a', { href: '/api/owner/backup' }, h('b', { textContent: T('💾 Download a backup', '💾 बैकअप डाउनलोड करें') }), h('span', { className: 'soft', textContent: T('Has customer numbers in it, so keep it private', 'इसमें ग्राहकों के नंबर हैं, इसे निजी रखें') }))),
    button(T('Sign out', 'साइन आउट'), async () => { if (!sure(T('Sign out on this phone? You will need the password again.', 'इस फ़ोन से साइन आउट करें? फिर पासवर्ड लगेगा।'))) return; await turnOff().catch(() => {}); await send('logout', {}); signIn(); }, 'quiet'));
}
const keep = (body: Settings, then: () => void = close) => save('settings', body, T('Saved. It is on the website now.', 'सेव हो गया। अब वेबसाइट पर है।')).then(then);
function news() {
  const en = input(all.settings.news, { maxLength: 140 }), hin = input(all.settings.newsHi, { maxLength: 140, lang: 'hi' });
  frame(T('Announcement', 'सूचना'), home, h('section', { className: 'card' }, field(T('What do you want to say?', 'क्या बताना है?'), en, T('Leave empty to remove it.', 'हटाने के लिए ख़ाली छोड़ दें।')), field(T('The same in Hindi (optional)', 'यही हिन्दी में (ज़रूरी नहीं)'), hin)), button(T('Save', 'सेव करें'), () => keep({ news: en.value.trim(), newsHi: hin.value.trim() })));
}
function payment() {
  const upi = input(all.settings.upi, { maxLength: 80, autocapitalize: 'none', placeholder: 'name@bank' }), payee = input(all.settings.payee, { maxLength: 60 }), share = choose(String(all.settings.advance ?? 0), [['0', T('No advance', 'एडवांस नहीं')], ...['20', '25', '30', '50', '100'].map((n): [string, string] => [n, n === '100' ? T('Full payment', 'पूरा भुगतान') : `${n}%`])]);
  frame(T('UPI payment', 'UPI भुगतान'), home, h('section', { className: 'card' }, h('p', { textContent: T('Money goes straight to your bank. A business UPI ID (free from Google Pay, PhonePe or Paytm for Business) works best.', 'पैसा सीधे आपके बैंक में आता है। बिज़नेस UPI ID (Google Pay, PhonePe या Paytm for Business से मुफ़्त) सबसे अच्छी रहती है।') }), field(T('Your UPI ID', 'आपकी UPI ID'), upi, T('Check every letter. Customers will pay to this ID.', 'हर अक्षर जाँचें। ग्राहक इसी ID पर भुगतान करेंगे।')), field(T('Name on your UPI', 'UPI पर नाम'), payee), field(T('Usual advance', 'आम एडवांस'), share, T('You can change it on each order.', 'हर ऑर्डर में बदल सकते हैं।'))), button(T('Save', 'सेव करें'), () => keep({ upi: upi.value.trim(), payee: payee.value.trim(), advance: Number(share.value) })));
}
function flavourList() {
  const box = h('textarea', { rows: 10, value: (all.settings.flavours ?? start.flavours).map((f) => (f.hi ? `${f.en} = ${f.hi}` : f.en)).join('\n') });
  frame(T('Flavours', 'फ़्लेवर'), home, h('section', { className: 'card' }, field(T('One flavour on each line', 'हर लाइन में एक फ़्लेवर'), box, T('To add Hindi, write: Mango = आम', 'हिन्दी के लिए लिखें: Mango = आम'))), button(T('Save', 'सेव करें'), () => keep({ flavours: box.value.split('\n').map((l) => l.split('=').map((x) => x.trim().slice(0, 40))).filter(([en]) => en).slice(0, 40).map(([en, hin]) => ({ en: en!, hi: hin ?? '' })) })));
}
function words() {
  const boxes = Object.entries(start.texts).map(([key, d]) => { const now = all.settings.texts?.[key]; return { key, d, en: h('textarea', { rows: 3, maxLength: 400, value: now?.en || d.en }), hin: h('textarea', { rows: 3, maxLength: 400, value: now?.hi || d.hi, lang: 'hi' }) }; });
  frame(T('Words', 'शब्द'), home, h('p', { className: 'soft', textContent: T('Empty a box to bring back the original words.', 'पुराने शब्द वापस लाने के लिए बॉक्स ख़ाली कर दें।') }), ...boxes.map((x) => h('details', { className: 'card' }, h('summary', { textContent: x.d.where }), field('English', x.en), field('हिन्दी', x.hin))),
    button(T('Save', 'सेव करें'), () => keep({ texts: Object.fromEntries(boxes.map((x) => [x.key, { en: x.en.value.trim() === x.d.en ? '' : x.en.value.trim(), hi: x.hin.value.trim() === x.d.hi ? '' : x.hin.value.trim() }]).filter(([, v]) => (v as Words).en || (v as Words).hi)) })));
}
function pictures() {
  const places: [string, string][] = [['hero', T('Homepage: big picture', 'होमपेज: बड़ी तस्वीर')], ['shruti', T('Shruti’s photo', 'श्रुति की फ़ोटो')], ...sectionList().filter((c) => !c.hidden).map((c): [string, string] => [`menu-${c.id}`, `${T('Menu', 'मेन्यू')}: ${T(c.name, c.hi || c.name)}`])], now = all.settings.pictures ?? {};
  frame(T('Pictures', 'तस्वीरें'), home, h('p', { className: 'soft', textContent: T('Tap a place to change its picture.', 'तस्वीर बदलने के लिए जगह चुनें।') }), ...places.map(([key, name]) => h('button', { type: 'button', className: 'card', onclick: () => go(() => {
    const pic = photoPicker(now[key] ? `/photo/${now[key]}` : '');
    frame(name, home, pic.row, button(T('Save', 'सेव करें'), async () => { const id = await pic.upload(now[key] ?? ''); if (!id) throw new Error(T('Choose a photo first.', 'पहले फ़ोटो चुनें।')); await keep({ pictures: { ...now, [key]: id } }); }), Boolean(now[key]) && button(T('Bring back the original picture', 'पहले वाली तस्वीर वापस लाएँ'), () => keep({ pictures: Object.fromEntries(Object.entries(now).filter(([k]) => k !== key)) }), 'quiet'));
  }) }, h('div', { className: 'row' }, h('h3', { textContent: name }), now[key] ? h('img', { className: 'thumb', src: `/photo/${now[key]}`, alt: '' }) : h('span', { className: 'soft', textContent: T('Original', 'पहले वाली') })))));
}
async function questions() {
  const read = async (path: string) => [...new DOMParser().parseFromString(await (await fetch(path)).text(), 'text/html').querySelectorAll('[data-questions] details')].map((d) => [d.querySelector('h2')!.textContent!.trim(), d.querySelector('p')!.firstChild?.textContent?.trim() ?? '']);
  let list = all.settings.questions ?? null;
  if (!list?.length) { const [en, hin] = await Promise.all([read('/questions/'), read('/hi/questions/')]); list = en.map(([q, a], i) => ({ q: q!, a: a!, qh: hin[i]?.[0] ?? '', ah: hin[i]?.[1] ?? '' })); }
  const boxes = h('div', { className: 'page', style: 'padding:0' }), rows = new Map<HTMLElement, () => Question>();
  const add = (x: Question, open = false) => {
    const q = input(x.q, { maxLength: 160 }), a = h('textarea', { rows: 4, maxLength: 800, value: x.a }), qh = input(x.qh, { maxLength: 160, lang: 'hi' }), ah = h('textarea', { rows: 4, maxLength: 800, value: x.ah, lang: 'hi' });
    const row = h('details', { className: 'card', open }, h('summary', { textContent: T(x.q, x.qh) || T('New question', 'नया सवाल') }), field(T('Question', 'सवाल'), q), field(T('Answer', 'जवाब'), a), field('सवाल (हिन्दी)', qh), field('जवाब (हिन्दी)', ah), button(T('Delete this question', 'यह सवाल हटाएँ'), () => { rows.delete(row); row.remove(); toast(T('Tap Save to finish', 'पूरा करने के लिए सेव दबाएँ')); }, 'quiet'));
    rows.set(row, () => ({ q: q.value.trim(), a: a.value.trim(), qh: qh.value.trim(), ah: ah.value.trim() })); boxes.append(row);
  };
  list.forEach((x) => add(x));
  frame(T('Questions', 'सवाल-जवाब'), home, boxes, button(T('+ Add a question', '+ सवाल जोड़ें'), () => add({ q: '', a: '', qh: '', ah: '' }, true), 'btn second wide'), button(T('Save', 'सेव करें'), () => { const all2 = [...rows.values()].map((get) => get()).filter((x) => x.q || x.a); if (all2.some((x) => !x.q || !x.a)) throw new Error(T('Every question needs an answer.', 'हर सवाल का जवाब लिखें।')); return keep({ questions: all2 }); }),
    Boolean(all.settings.questions) && button(T('Bring back the original questions', 'पुराने सवाल वापस लाएँ'), () => { if (sure(T('Undo all your changes to the questions?', 'सवालों के सारे बदलाव वापस लें?'))) return keep({ questions: null }); }, 'quiet'));
}
function reviews() {
  const card = (r: { id: number; name: string; stars: number; text: string; shown: number }, path: string, about = '', photos: string[] = []) => h('section', { className: 'card' }, h('div', { className: 'row' }, h('h3', { textContent: r.name }), h('span', { textContent: '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars), ariaLabel: `${r.stars}/5` })), about && h('span', { className: 'soft', textContent: about }), h('p', { textContent: r.text || T('(no words)', '(कोई शब्द नहीं)') }), photos.length > 0 && h('div', { className: 'shots' }, ...photos.map((p) => h('img', { src: `/photo/${p}`, alt: '' }))),
    h('div', { className: 'two-up' }, button(r.shown ? T('Take off website', 'वेबसाइट से हटाएँ') : T('Show on website', 'वेबसाइट पर दिखाएँ'), async () => { await save(path, { id: r.id, shown: !r.shown }); reviews(); }, r.shown ? 'btn second' : 'btn'), button(T('Delete', 'मिटाएँ'), async () => { if (sure(T('Delete this review?', 'यह रिव्यू मिटाएँ?'))) { await save(`${path}-delete`, { id: r.id }); reviews(); } }, 'quiet')));
  const cake = (slug: string) => { const name = slug.replaceAll('-', ' '); return `${name[0]!.toUpperCase()}${name.slice(1)}`; };
  frame(T('Reviews', 'रिव्यू'), home, !all.reviews.length && !all.productReviews.length && h('p', { className: 'card soft', textContent: T('No reviews yet. Customers can write one after their cake is given, or on a cake’s own page.', 'अभी कोई रिव्यू नहीं। केक मिलने के बाद, या केक के अपने पेज पर ग्राहक रिव्यू लिख सकते हैं।') }),
    all.productReviews.length > 0 && h('h2', { textContent: T('On cake pages', 'केक के पेज पर') }), all.productReviews.some((r) => !r.shown) && h('p', { className: 'soft', textContent: T('Anyone can write these, so check that you know the customer first.', 'ये कोई भी लिख सकता है, इसलिए पहले देख लें कि ग्राहक आपका है।') }), ...all.productReviews.map((r) => card(r, 'product-review', cake(r.product), r.photos)),
    all.reviews.length > 0 && h('h2', { textContent: T('From finished orders', 'पूरे हुए ऑर्डर से') }), ...all.reviews.map((r) => card(r, 'review')));
}

/* ---------- customers ---------- */
function people() {
  const soon = all.orders.filter((o) => { if (!o.remind || o.status !== 'done') return false; const d = daysTo(`${Number(o.due.slice(0, 4)) + 1}${o.due.slice(4)}`); return d >= 0 && d <= 21; });
  const find = input('', { type: 'search', placeholder: T('Name or number', 'नाम या नंबर') }), list = h('div', { className: 'page', style: 'padding:0' });
  const paint = () => { const q = find.value.trim().toLowerCase(); list.replaceChildren(...all.customers.filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q.replace(/\D/g, '') || '-')).slice(0, 60).map((c) => h('button', { type: 'button', className: 'card', onclick: () => go(() => person(c.id)) }, h('div', { className: 'row' }, h('h3', { textContent: c.name }), h('span', { className: 'soft', textContent: T(`${c.orders} order${c.orders === 1 ? '' : 's'}`, `${c.orders} ऑर्डर`) }))))); };
  find.addEventListener('input', paint); paint();
  frame(T('Customers', 'ग्राहक'), home, soon.length > 0 && h('section', { className: 'card' }, h('h2', { textContent: T('Celebrations coming up', 'आने वाले ख़ास दिन') }), h('p', { className: 'soft', textContent: T('They asked for a message this year.', 'इन्होंने इस साल मैसेज माँगा था।') }), ...soon.map((o) => h('div', { className: 'row' }, h('span', { textContent: `${o.name}: ${word(o.details.occasion ?? '')}, ${o.due.slice(8)}/${o.due.slice(5, 7)}` }), h('a', { className: 'btn', href: whatsappLink(o.phone, o.lang === 'hi' ? `नमस्ते ${o.name},\n\nपिछले साल आपने हमसे केक लिया था। वह ख़ास दिन फिर आ रहा है। 🎂 इस बार भी केक बनाएँ?\n${location.origin}/hi/\n\nDessert Delights` : `Hello ${o.name},\n\nYou ordered a cake from us last year, and the day is coming again. 🎂 Shall we make this one too?\n${location.origin}/\n\nDessert Delights`), textContent: T('Message', 'मैसेज') })))),
    all.customers.length > 0 ? field(T('Find a customer', 'ग्राहक खोजें'), find) : h('p', { className: 'card soft', textContent: T('Customers are saved here when they order.', 'ऑर्डर करने पर ग्राहक यहाँ अपने आप जुड़ते हैं।') }), list);
}
function person(id: number) {
  const c = all.customers.find((x) => x.id === id);
  if (!c) return close();
  const note = h('textarea', { rows: 2, maxLength: 400, value: c.note });
  frame(c.name, home, h('section', { className: 'card' }, h('div', { className: 'two-up' }, h('a', { className: 'btn', href: `https://wa.me/${c.phone}`, textContent: 'WhatsApp' }), h('a', { className: 'btn second', href: `tel:+${c.phone}`, textContent: T('Call', 'कॉल करें') })), h('p', { textContent: `+${c.phone.slice(0, 2)} ${c.phone.slice(2, 7)} ${c.phone.slice(7)}` }), h('p', { textContent: T(`Paid so far: ${rupees(c.spent ?? 0)}`, `अब तक भुगतान: ${rupees(c.spent ?? 0)}`) })),
    h('section', { className: 'card' }, field(T('Remember about them', 'इनके बारे में याद रखें'), note, T('For example: likes less sweet. Only you see this, and it shows on every order of theirs.', 'जैसे: कम मीठा पसंद है। यह सिर्फ़ आपको दिखता है, इनके हर ऑर्डर पर।')), button(T('Save note', 'नोट सेव करें'), async () => { await save('customer', { id, note: note.value }); person(id); }, 'btn second wide')),
    ...all.orders.filter((o) => o.customer === id).map((o) => h('button', { type: 'button', className: 'card', onclick: () => go(() => order(o.id)) }, h('div', { className: 'row' }, h('h3', { textContent: `${orderNo(o.id)} · ${near(o.due)}` }), h('span', { className: `tag ${o.status}`, textContent: stepName(o.status) })), h('span', { className: 'soft', textContent: what(o) }))),
    button(T('Delete this customer and their orders', 'ग्राहक और उनके ऑर्डर मिटाएँ'), async () => { if (sure(T('This cannot be undone. Their orders go too, and the payments leave your Money page. Delete this customer?', 'यह वापस नहीं होगा। इनके ऑर्डर भी मिटेंगे और भुगतान “पैसा” पेज से हट जाएँगे। ग्राहक को मिटाएँ?'))) { await save('customer-delete', { id }, T('Deleted', 'मिटा दिया')); close(); } }, 'quiet'));
}

/* ---------- start ---------- */
function signIn() {
  const key = input('', { type: 'password', autocomplete: 'current-password', name: 'password' }), form = h('form', { className: 'enter' }, h('img', { src: '/logo-192.png', alt: 'Dessert Delights' }), h('h1', { textContent: T('My bakery', 'मेरी बेकरी'), style: 'text-align:center' }), h('input', { hidden: true, name: 'username', autocomplete: 'username', value: 'bakery' }), field(T('Password', 'पासवर्ड'), key), h('button', { className: 'btn wide', textContent: T('Sign in', 'साइन इन') }), h('p', { className: 'small', textContent: T('This phone stays signed in for 6 months.', 'यह फ़ोन 6 महीने तक साइन इन रहेगा।') }));
  form.addEventListener('submit', async (e) => { e.preventDefault(); try { await send('login', { key: key.value }); await load(); } catch (x) { toast((x as Error).message, true); } });
  app.replaceChildren(h('main', {}, form));
}
async function load() { all = renamed(await send('all')); alertsOn = canAlert && Notification.permission === 'granted' && Boolean(await phoneNow().catch(() => null)); home(); }
// New orders appear by themselves while a main tab is open. Inner screens are left alone, so nothing typed is lost.
const refresh = async () => { if (!all || document.hidden || back || document.querySelector('.enter')) return; const before = badge(), typing = document.activeElement instanceof HTMLInputElement; const fresh = await send('all').catch(() => null); if (!fresh || back || typing) return; const at = scrollY; all = renamed(fresh); home(); scrollTo(0, at); if (badge() > before) toast(T('Something new needs you', 'कुछ नया आया है')); };
/** An app left open on the phone keeps its old screens. It reloads itself when a newer one is out, never in the middle of something. */
const screens = (page: Document) => [...page.querySelectorAll<HTMLScriptElement>('script[type=module][src]')].map((x) => x.getAttribute('src')).join() + page.querySelector('#start')?.textContent;
const mine = screens(document); let looked = Date.now();
const newer = async () => {
  if (!all || document.hidden || back || Date.now() - looked < 600_000) return; looked = Date.now();
  const page = await fetch('/admin/', { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : '')).catch(() => ''), now = page && screens(new DOMParser().parseFromString(page, 'text/html'));
  if (now && now !== mine && page.includes('id="start"') && !back && !(document.activeElement instanceof HTMLInputElement)) location.reload();
};
setInterval(newer, 60_000); document.addEventListener('visibilitychange', newer);
setInterval(refresh, 60_000);
document.addEventListener('visibilitychange', refresh);
document.documentElement.lang = hi ? 'hi' : 'en-IN';
app.append(h('p', { className: 'enter soft', textContent: T('Opening…', 'खुल रहा है…') }));
load().catch((e: Error) => { if (!document.querySelector('form.enter')) app.replaceChildren(h('div', { className: 'enter' }, h('p', { textContent: e.message }), button(T('Try again', 'फिर कोशिश करें'), () => location.reload()))); });
