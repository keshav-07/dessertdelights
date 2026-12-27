/** The owner's page: four tabs, one job per screen, and always one obvious next button. */
import { h, type Child } from '../lib/dom.ts';
import { niceDate, whatsappLink } from '../lib/order.ts';
import { hindi, occasions } from '../lib/cake.ts';
import { clock, cleanPhone, dueNow, orderNo, rupees, stepMessage, stepNames, steps, type Status } from '../lib/shop.ts';
import type { Item, Question, Sections, Story } from '../lib/live.ts';
import { festivalDates, festivalFor, festivals, type Choice } from '../lib/festival.ts';

interface Order { id: number; token: string; customer: number; source: string; status: Status; due: string; details: Record<string, string>; lang: 'en' | 'hi'; price: number | null; advance: number; paid: number; claim: string; note: string; created: string; private_note: string; remind: number; name: string; phone: string }
interface Customer { id: number; name: string; phone: string; orders: number; spent: number | null; last: string | null }
interface Review { id: number; order_id: number; name: string; stars: number; text: string; shown: number }
interface Words { en: string; hi: string }
interface Settings { texts?: Record<string, Words>; pictures?: Record<string, string>; fullDates?: string[]; flavours?: Words[]; news?: string; newsHi?: string; upi?: string; payee?: string; advance?: number; sections?: Sections; questions?: Question[] | null; perKg?: number; festival?: Choice; stories?: Story[] }
interface All { today: string; orders: Order[]; customers: Customer[]; items: Item[]; reviews: Review[]; settings: Settings }
type Start = { cakes: (Pick<Item, 'id' | 'name' | 'name_hi' | 'category' | 'home'> & { src: string })[]; texts: Record<string, Words & { where: string }>; categories: { id: string; name: string; hi: string }[]; flavours: Words[] };

const app = document.getElementById('app')!, start: Start = JSON.parse(document.getElementById('start')!.textContent!);
let hi = localStorage.getItem('dd-admin-hi') === '1';
const T = (en: string, hindiWords: string) => (hi ? hindiWords : en);
const word = (v: string) => (hi ? hindi[v] ?? v : v);
let all: All, tab = 'orders', show = 'todo', back: (() => void) | null = null;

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
const save = async (path: string, body: unknown, done = T('Saved', 'सेव हो गया')) => { all = await send(path, body); toast(done); void fetch('/api/site', { cache: 'reload' }).catch(() => null); /* so this phone sees the change at once */ };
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
const what = (o: Order) => [o.details.what, word(o.details.occasion ?? ''), o.details.flavour, o.details.size].filter(Boolean).join(', ') || T('Cake', 'केक');
const trackLink = (o: Order) => `${location.origin}${o.lang === 'hi' ? '/hi' : ''}/order/#${o.token}`;
const tell = (o: Order) => { location.href = whatsappLink(o.phone, stepMessage(o, trackLink(o), o.lang, niceDate(o.due, o.lang))); };

/** Makes any phone photo upright and light, about 90 KB, before it is sent. It tries a good quality first and goes lower only for busy photos. */
const lightEnough = 90_000;
async function shrink(file: ImageBitmapSource): Promise<Blob> {
  const pic = await createImageBitmap(file).catch(() => { throw new Error(T('This photo could not be opened. Try another one.', 'यह फ़ोटो नहीं खुली। दूसरी चुनें।')); });
  let best: Blob | null = null;
  for (const [side, quality] of [[900, 0.8], [900, 0.65], [760, 0.65], [760, 0.5]] as const) {
    const k = Math.min(1, side / Math.max(pic.width, pic.height)), c = h('canvas', { width: Math.max(1, Math.round(pic.width * k)), height: Math.max(1, Math.round(pic.height * k)) }), g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff6ea'; g.fillRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0, c.width, c.height);
    const as = (type: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, quality));
    // iPhones cannot make WebP and hand back a large PNG instead, so they use JPEG.
    let made = await as('image/webp'); if (made?.type !== 'image/webp') made = await as('image/jpeg');
    if (made && (!best || made.size < best.size)) best = made;
    if (best && best.size <= lightEnough) break;
  }
  pic.close();
  if (!best) throw new Error(T('This photo could not be opened. Try another one.', 'यह फ़ोटो नहीं खुली। दूसरी चुनें।'));
  return best;
}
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
const badge = () => all.orders.filter((o) => o.status === 'new' || (o.claim && o.status !== 'cancelled')).length;
function frame(title: string, goBack: (() => void) | null, ...inside: Child[]) {
  back = goBack;
  const tabs: [string, string, string, () => void][] = [['orders', '🧾', T('Orders', 'ऑर्डर'), orders], ['cakes', '🎂', T('Cakes', 'केक'), cakes], ['site', '✏️', T('Website', 'वेबसाइट'), website], ['people', '👥', T('Customers', 'ग्राहक'), people]];
  const n = badge();
  app.replaceChildren(h('header', { className: 'bar-top' }, goBack && button(T('‹ Back', '‹ पीछे'), () => history.back(), ''), h('h1', { className: 'grow', textContent: title }), !goBack && button(hi ? 'English' : 'हिन्दी', () => { hi = !hi; localStorage.setItem('dd-admin-hi', hi ? '1' : '0'); document.documentElement.lang = hi ? 'hi' : 'en-IN'; void rememberLang(); home(); }, '')),
    h('main', { className: 'page' }, ...inside),
    h('nav', { className: 'tabs', ariaLabel: T('Main', 'मुख्य') }, ...tabs.map(([id, icon, name, open]) => { const b = h('button', { type: 'button' }, h('span', { textContent: icon, ariaHidden: 'true' }), name, id === 'orders' && n > 0 && h('i', { className: 'dot', textContent: String(n), ariaLabel: T(`${n} need you`, `${n} देखें`) })); if (id === tab) b.setAttribute('aria-current', 'page'); b.addEventListener('click', () => { tab = id; open(); }); return b; })));
  scrollTo(0, 0);
}
const home = () => ({ orders, cakes, site: website, people })[tab]!();
/** Opens an inner screen. The phone's own back button closes it. */
function go(open: () => void) { if (!back) history.pushState({ inner: true }, ''); open(); }
addEventListener('popstate', () => { if (all) home(); });
const close = () => { if (history.state?.inner) history.back(); else home(); };

/* ---------- orders ---------- */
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
  for (const o of left) if (o.details.flavour) flavours.set(o.details.flavour, (flavours.get(o.details.flavour) ?? 0) + 1);
  const names = [T('Today', 'आज'), T('Tomorrow', 'कल'), T('Next 7 days', 'अगले 7 दिन')], total = [...flavours].map(([f, n]) => `${f} × ${n}`).join(', ');
  const lines = (o: Order) => { const d = o.details; return [d.what, d.idea].concat([[d.size, d.flavour, word(d.shape ?? ''), word(d.tiers ?? ''), d.colour].filter(Boolean).join(', '), d.name && `${T('Name on cake', 'केक पर नाम')}: ${d.name}`, o.private_note && `${T('My note', 'मेरा नोट')}: ${o.private_note}`]).filter((x): x is string => Boolean(x)); };
  const plain = [`${T('Baking list', 'बेकिंग लिस्ट')}: ${names[span]}`, total, ...list.map((o) => `${o.status === 'ready' ? '✅' : '▫️'} ${orderNo(o.id)} ${o.name}, ${near(o.due)} ${clock(o.details.time, hi ? 'hi' : 'en')}\n${lines(o).join('\n')}`)].filter(Boolean).join('\n\n');
  frame(T('Baking list', 'बेकिंग लिस्ट'), home, h('div', { className: 'pills' }, ...names.map((name, i) => { const b = h('button', { type: 'button', textContent: name, onclick: () => { span = i; baking(); } }); b.setAttribute('aria-pressed', String(i === span)); return b; })),
    h('section', { className: 'card' }, h('div', { className: 'row' }, h('h2', { textContent: names[span] }), h('b', { textContent: T(`${left.length} to make`, `${left.length} बनाने हैं`) })), total && h('p', { textContent: total })),
    waiting > 0 && h('p', { className: 'tag new', textContent: T(`${waiting} more not confirmed yet. See Orders.`, `${waiting} और अभी पक्के नहीं हुए। ऑर्डर में देखें।`) }),
    ...list.map((o) => h('section', { className: `card${o.status === 'ready' ? ' off' : ''}` }, h('div', { className: 'row' }, h('h3', { textContent: [near(o.due), clock(o.details.time, hi ? 'hi' : 'en')].filter(Boolean).join(', ') }), h('span', { className: `tag ${o.status}`, textContent: stepName(o.status) })), h('div', {}, h('b', { textContent: `${o.name} · ${orderNo(o.id)}` }), ...lines(o).map((x) => h('p', { textContent: x }))),
      h('div', { className: 'two-up no-print' }, o.status === 'confirmed' ? button(T('Started', 'शुरू किया'), async () => { await save('order', { id: o.id, status: 'baking' }); baking(); }, 'btn') : o.status === 'baking' && button(T('It is ready', 'तैयार है'), async () => { await save('order', { id: o.id, status: 'ready' }); baking(); tell(all.orders.find((x) => x.id === o.id)!); }, 'btn'), button(T('Open order', 'ऑर्डर खोलें'), () => order(o.id), 'btn second')))),
    !list.length && h('p', { className: 'card soft', textContent: T('Nothing to bake here.', 'यहाँ बनाने को कुछ नहीं है।') }), list.length > 0 && h('div', { className: 'two-up no-print' }, button(T('Print', 'प्रिंट'), () => print(), 'btn second'), h('a', { className: 'btn second', href: `https://wa.me/?text=${encodeURIComponent(plain)}`, textContent: T('Send to helper', 'साथी को भेजें') })));
}

/* ---------- numbers ---------- */
let when = 0;
/** What sold and what it brought in, from the orders already on this phone. Cancelled orders are left out. */
function numbers() {
  const names = [T('Last 7 days', 'पिछले 7 दिन'), T('Last 30 days', 'पिछले 30 दिन'), T('Last 12 months', 'पिछले 12 महीने')], days = [7, 30, 365][when]!;
  const inside = (from: number, to: number) => all.orders.filter((o) => { const n = -daysTo(o.due); return o.status !== 'cancelled' && n >= from && n < to; });
  const list = inside(0, days), before = inside(days, days * 2), sum = (l: Order[], pick: (o: Order) => number) => l.reduce((n, o) => n + pick(o), 0), got = sum(list, (o) => o.paid), left = sum(list, (o) => (['new', 'quoted'].includes(o.status) ? 0 : Math.max(0, (o.price ?? 0) - o.paid)));
  const top = (pick: (o: Order) => string | undefined) => { const n = new Map<string, number>(); for (const o of list) { const k = pick(o)?.trim(); if (k) n.set(k, (n.get(k) ?? 0) + 1); } return [...n].sort((a, b) => b[1] - a[1]).slice(0, 5); };
  const table = (title: string, rows: [string, number][]) => rows.length > 0 && h('section', { className: 'card' }, h('h3', { textContent: title }), ...rows.map(([name, n]) => h('div', {}, h('div', { className: 'row' }, h('span', { textContent: name }), h('b', { textContent: String(n) })), h('i', { className: 'meter', style: `width:${Math.round((n / rows[0]![1]) * 100)}%`, ariaHidden: 'true' }))));
  const regulars = new Set(list.filter((o) => (all.customers.find((c) => c.id === o.customer)?.orders ?? 0) > 1).map((o) => o.customer)).size;
  frame(T('My numbers', 'मेरा हिसाब'), home, h('div', { className: 'pills' }, ...names.map((name, i) => { const b = h('button', { type: 'button', textContent: name, onclick: () => { when = i; numbers(); } }); b.setAttribute('aria-pressed', String(i === when)); return b; })),
    h('div', { className: 'sums' }, ...([[String(list.length), T('Orders', 'ऑर्डर')], [rupees(got), T('Received', 'मिला')], [rupees(left), T('Still to come', 'मिलना बाक़ी')]] as const).map(([n, name]) => h('div', { className: 'card' }, h('span', { className: 'big', textContent: n, style: n.length > 6 ? 'font-size:22px' : '' }), h('span', { className: 'soft', textContent: name })))),
    when < 2 && h('p', { className: 'soft', textContent: T(`The ${days} days before that: ${before.length} orders, ${rupees(sum(before, (o) => o.paid))} received.`, `उससे पहले के ${days} दिन: ${before.length} ऑर्डर, ${rupees(sum(before, (o) => o.paid))} मिले।`) }),
    list.length > 0 && h('p', { className: 'soft', textContent: T(`Customers who have ordered more than once: ${regulars}`, `एक से ज़्यादा बार मँगाने वाले ग्राहक: ${regulars}`) }),
    table(T('Flavours asked for most', 'सबसे ज़्यादा माँगे गए फ़्लेवर'), top((o) => o.details.flavour)), table(T('What it was for', 'किस मौक़े के लिए'), top((o) => word(o.details.occasion ?? ''))),
    table(T('Cakes people want again', 'जैसे केक लोग चाहते हैं'), top((o) => o.details.idea?.match(/^Like your (.+?)(?:\n|$)/)?.[1] ?? o.details.idea?.match(/^आपके (.+?) जैसा/)?.[1])), table(T('Where orders came from', 'ऑर्डर कहाँ से आए'), top((o) => ({ website: T('Website', 'वेबसाइट'), phone: T('Phone call', 'फ़ोन कॉल'), 'Phone call': T('Phone call', 'फ़ोन कॉल'), Instagram: T('Instagram', 'इंस्टाग्राम'), 'At the bakery': T('At the bakery', 'बेकरी पर') })[o.source] ?? o.source)),
    !list.length && h('p', { className: 'card soft', textContent: T('No orders in these days yet. The numbers fill in by themselves.', 'इन दिनों में अभी कोई ऑर्डर नहीं। हिसाब अपने आप भरेगा।') }), h('p', { className: 'soft', textContent: T('Counted by the day the order was for.', 'ऑर्डर जिस दिन के लिए था, उसी दिन से गिना गया है।') }));
}

const openOrder = (o: Order) => !['done', 'cancelled'].includes(o.status);
function orders() {
  const list = all.orders, open = list.filter(openOrder), groups: Record<string, Order[]> = {
    todo: open.filter((o) => o.status === 'new' || o.claim), soon: open, all: list.filter((o) => !openOrder(o)).reverse() };
  if (show === 'todo' && !groups.todo!.length) show = 'soon';
  const month = all.today.slice(0, 7), got = list.filter((o) => o.due.startsWith(month)).reduce((n, o) => n + o.paid, 0);
  const sums: [string, string][] = [[String(open.filter((o) => daysTo(o.due) === 0).length), T('For today', 'आज के')], [String(open.filter((o) => daysTo(o.due) === 1).length), T('For tomorrow', 'कल के')], [rupees(got), T('Paid, this month', 'इस महीने मिला')]];
  const names: Record<string, string> = { todo: T('Needs you', 'आपको देखना है'), soon: T('All open', 'चल रहे'), all: T('Finished', 'पूरे हुए') };
  frame(T('My bakery', 'मेरी बेकरी'), null,
    h('div', { className: 'sums' }, ...sums.map(([n, name]) => h('div', { className: 'card' }, h('span', { className: 'big', textContent: n, style: n.length > 6 ? 'font-size:22px' : '' }), h('span', { className: 'soft', textContent: name })))),
    canAlert && !alertsOn && button(T('🔔 Turn on alerts for new orders', '🔔 नए ऑर्डर की सूचना चालू करें'), () => go(alerts), 'btn wide'),
    button(T('👩‍🍳 Baking list', '👩‍🍳 बेकिंग लिस्ट'), () => go(baking), 'btn second wide'),
    button(T('📊 My numbers', '📊 मेरा हिसाब'), () => go(numbers), 'btn second wide'),
    button(T('+ Add an order from a call or Instagram', '+ कॉल या इंस्टाग्राम वाला ऑर्डर जोड़ें'), () => go(newOrder), 'btn second wide'),
    h('div', { className: 'pills' }, ...Object.entries(names).map(([k, name]) => { const b = h('button', { type: 'button', textContent: `${name} (${groups[k]!.length})`, onclick: () => { show = k; orders(); } }); b.setAttribute('aria-pressed', String(k === show)); return b; })),
    ...groups[show]!.slice(0, 100).map((o) => h('button', { type: 'button', className: 'card', onclick: () => go(() => order(o.id)) },
      h('div', { className: 'row' }, h('h3', { textContent: `${o.name} · ${near(o.due)}` }), h('span', { className: `tag ${o.claim ? 'claim' : o.status}`, textContent: o.claim ? T('Says paid', 'भुगतान बताया') : stepName(o.status) })),
      h('div', { className: 'row soft' }, h('span', { textContent: `${orderNo(o.id)} · ${what(o)}` }), h('b', { textContent: o.price ? rupees(o.price) : '' })))),
    !groups[show]!.length && h('p', { className: 'card soft', textContent: T('Nothing here right now. New orders appear by themselves.', 'अभी यहाँ कुछ नहीं है। नए ऑर्डर अपने आप दिखेंगे।') }));
}
function order(id: number) {
  const o = all.orders.find((x) => x.id === id);
  if (!o) return close();
  const again = () => order(id), d = o.details, now = dueNow(o), rest = Math.max(0, (o.price ?? 0) - o.paid);
  const change = async (body: object, message: boolean) => { await save('order', { id, ...body }); again(); if (message) tell(all.orders.find((x) => x.id === id)!); };
  let next: HTMLElement | null = null;
  if (o.claim) {
    const sum = cash(now);
    next = h('section', { className: 'card' }, h('h2', { textContent: T('Did the money arrive?', 'क्या पैसा आ गया?') }), h('p', { textContent: T('Open your UPI app and check. The customer says they have paid.', 'अपना UPI ऐप खोलकर देखें। ग्राहक ने बताया है कि भुगतान कर दिया।') }), o.claim !== 'yes' && h('p', {}, T('Payment number: ', 'पेमेंट नंबर: '), h('b', { textContent: o.claim })), field(T('Amount received (₹)', 'कितना मिला (₹)'), sum),
      button(T('Yes, it arrived', 'हाँ, मिल गया'), () => change({ received: amount(sum), ...(o.status === 'quoted' && { status: 'confirmed' }) }, o.status === 'quoted')), button(T('No, not yet', 'नहीं, अभी नहीं'), () => change({ claim: '' }, false), 'btn second wide'));
  } else if (o.status === 'new' || o.status === 'quoted') {
    const price = cash(o.price), advance = cash(o.advance), note = h('textarea', { rows: 2, maxLength: 400, value: o.note });
    const share = all.settings.advance ?? 0; let own = Boolean(o.advance);
    advance.addEventListener('input', () => { own = true; });
    price.addEventListener('input', () => { if (!own && share && /^\d+$/.test(price.value)) advance.value = String(Math.round(Number(price.value) * share / 100 / 10) * 10); });
    const body = () => { const p = amount(price); if (!p) throw new Error(T('Write the price first.', 'पहले क़ीमत लिखें।')); return { price: p, advance: amount(advance), note: note.value, status: 'quoted' }; };
    next = h('section', { className: 'card' }, h('h2', { textContent: o.status === 'new' ? T('What is the price?', 'क़ीमत कितनी है?') : T('Waiting for the customer', 'ग्राहक के जवाब का इंतज़ार') }), h('div', { className: 'two-up' }, field(T('Price (₹)', 'क़ीमत (₹)'), price), field(T('Advance (₹)', 'एडवांस (₹)'), advance)), field(T('Message to the customer (optional)', 'ग्राहक के लिए संदेश (ज़रूरी नहीं)'), note),
      button(o.status === 'new' ? T('Send price on WhatsApp', 'WhatsApp पर क़ीमत भेजें') : T('Send price again', 'क़ीमत फिर भेजें'), () => change(body(), true)), button(T('Customer agreed: confirm it', 'ग्राहक मान गया: पक्का करें'), () => change({ ...body(), status: 'confirmed' }, true), 'btn second wide'));
  } else {
    const to = steps[steps.indexOf(o.status as (typeof steps)[number]) + 1];
    const names: Partial<Record<Status, string>> = { baking: T('I have started making it', 'मैंने बनाना शुरू किया'), ready: T('It is ready', 'यह तैयार है'), done: T('Handed over', 'ग्राहक को दे दिया') };
    if (o.status !== 'cancelled' && to) next = h('section', { className: 'card' }, h('h2', { textContent: T('Next step', 'अगला काम') }), to === 'done' && rest > 0 && h('p', { className: 'tag new', textContent: T(`${rupees(rest)} is still to be paid`, `${rupees(rest)} मिलना बाक़ी है`) }), button(`${names[to]}${T(', tell customer', ', ग्राहक को बताएँ')}`, () => change({ status: to }, true)), button(T('Do it without a message', 'बिना मैसेज के करें'), () => change({ status: to }, false), 'quiet'));
  }
  const rows: [string, string][] = [[T('Date', 'तारीख़'), niceDate(o.due, hi ? 'hi' : 'en')], [T('Time', 'समय'), clock(d.time, hi ? 'hi' : 'en')], [T('Order', 'ऑर्डर'), d.what ?? ''], [T('Occasion', 'मौक़ा'), word(d.occasion ?? '')], [T('Shape', 'आकार'), [d.shape, d.tiers].filter((x): x is string => Boolean(x)).map(word).join(', ')], [T('Colour', 'रंग'), d.colour ?? ''], [T('Flavour', 'फ़्लेवर'), d.flavour ?? ''], [T('Name on cake', 'केक पर नाम'), d.name ?? ''], [T('Size', 'साइज़'), d.size ?? ''], [T('Idea', 'आइडिया'), d.idea ?? ''], [T('Photo', 'फ़ोटो'), d.photo ? T('Sending it in the chat', 'चैट में भेजेंगे') : ''], [T('Collect or deliver', 'पिकअप या डिलीवरी'), d.handover ?? ''], [T('Came from', 'कहाँ से'), o.source]];
  const pay = cash(rest), due = input(o.due, { type: 'date' }), time = input(d.time, { type: 'time' }), mine = h('textarea', { rows: 2, maxLength: 400, value: o.private_note }), price2 = cash(o.price), paid2 = cash(o.paid);
  frame(orderNo(o.id), home, h('div', { className: 'row' }, h('h2', { textContent: o.name }), h('span', { className: `tag ${o.status}`, textContent: stepName(o.status) })), next,
    h('section', { className: 'card' }, h('div', { className: 'two-up' }, h('a', { className: 'btn second', href: `https://wa.me/${o.phone}`, textContent: 'WhatsApp' }), h('a', { className: 'btn second', href: `tel:+${o.phone}`, textContent: T('Call', 'कॉल करें') })), h('dl', { className: 'facts' }, ...rows.filter(([, v]) => v).map(([k, v]) => h('div', {}, h('dt', { textContent: k }), h('dd', { textContent: v })))), d.sketch?.startsWith(location.origin) && h('a', { href: d.sketch, target: '_blank', textContent: T('See the cake drawing', 'केक का चित्र देखें') })),
    o.price !== null && h('section', { className: 'card' }, h('h3', { textContent: T('Money', 'पैसा') }), h('dl', { className: 'facts' }, ...([[T('Price', 'क़ीमत'), o.price], [T('Received', 'मिला'), o.paid], [T('Left', 'बाक़ी'), rest]] as [string, number][]).map(([k, v]) => h('div', {}, h('dt', { textContent: k }), h('dd', { textContent: rupees(v) })))), rest > 0 && !o.claim && field(T('Got money now? (₹)', 'अभी पैसा मिला? (₹)'), pay), rest > 0 && !o.claim && button(T('Add this payment', 'यह भुगतान जोड़ें'), () => { const n = amount(pay); if (!n) throw new Error(T('Write the amount.', 'रक़म लिखें।')); return change({ received: n }, false); }, 'btn second wide')),
    h('details', { className: 'card' }, h('summary', { textContent: T('Change this order', 'ऑर्डर बदलें') }), h('div', { className: 'page', style: 'padding:0' }, h('div', { className: 'two-up' }, field(T('Date', 'तारीख़'), due), field(T('Pickup time', 'कितने बजे'), time)), h('div', { className: 'two-up' }, field(T('Price (₹)', 'क़ीमत (₹)'), price2), field(T('Total received (₹)', 'कुल मिला (₹)'), paid2)), field(T('My own note (customer never sees it)', 'मेरा नोट (ग्राहक को नहीं दिखता)'), mine),
      button(T('Save changes', 'बदलाव सेव करें'), () => { const p = amount(paid2) ?? 0; return change({ due: due.value, time: time.value, price: amount(price2), private_note: mine.value, ...(p !== o.paid && { paid: p }) }, false); }), button(T('Copy the customer’s link', 'ग्राहक का लिंक कॉपी करें'), async () => { await navigator.clipboard.writeText(trackLink(o)); toast(T('Copied', 'कॉपी हो गया')); }, 'btn second wide'),
      openOrder(o) ? button(T('Cancel this order', 'ऑर्डर रद्द करें'), async () => { if (sure(T('Cancel this order?', 'यह ऑर्डर रद्द करें?'))) await change({ status: 'cancelled' }, sure(T('Also tell the customer on WhatsApp?', 'ग्राहक को WhatsApp पर बताएँ?'))); }, 'quiet') : button(T('Open this order again', 'ऑर्डर फिर खोलें'), () => change({ status: 'confirmed' }, false), 'quiet'), button(T('Delete this order for ever', 'ऑर्डर हमेशा के लिए मिटाएँ'), async () => { if (sure(T('This cannot be undone. Delete this order and its payment record?', 'यह वापस नहीं होगा। ऑर्डर और उसका भुगतान रिकॉर्ड मिटाएँ?'))) { await save('order-delete', { id }, T('Deleted', 'मिटा दिया')); close(); } }, 'quiet'))));
}
function newOrder() {
  const name = input('', { maxLength: 60 }), phone = input('', { type: 'tel', maxLength: 20 }), due = input(all.today, { type: 'date', min: all.today }), time = input('', { type: 'time' }), item = h('textarea', { rows: 3, maxLength: 500 }), price = cash(), advance = cash(), from = choose('Phone call', [['Phone call', T('Phone call', 'फ़ोन कॉल')], ['Instagram', T('Instagram', 'इंस्टाग्राम')], ['WhatsApp', 'WhatsApp'], ['At the bakery', T('At the bakery', 'बेकरी पर')]]), lang = choose('hi', [['hi', 'हिन्दी'], ['en', 'English']]);
  frame(T('New order', 'नया ऑर्डर'), home, h('section', { className: 'card' }, field(T('Customer name', 'ग्राहक का नाम'), name), field(T('Mobile number', 'मोबाइल नंबर'), phone), h('div', { className: 'two-up' }, field(T('Date', 'तारीख़'), due), field(T('Pickup time', 'कितने बजे'), time)), field(T('What do they want?', 'क्या चाहिए?'), item), h('div', { className: 'two-up' }, field(T('Price (₹)', 'क़ीमत (₹)'), price), field(T('Advance (₹)', 'एडवांस (₹)'), advance)), h('div', { className: 'two-up' }, field(T('Came from', 'कहाँ से आया'), from), field(T('Message language', 'मैसेज की भाषा'), lang)),
    button(T('Save order', 'ऑर्डर सेव करें'), async () => {
      if (!cleanPhone(phone.value)) throw new Error(T('Write a 10-digit mobile number.', '10 अंकों का मोबाइल नंबर लिखें।'));
      await save('new-order', { customer: name.value, phone: phone.value, due: due.value, details: { what: item.value, time: time.value }, price: amount(price), advance: amount(advance), source: from.value, lang: lang.value });
      order(Math.max(...all.orders.map((o) => o.id)));
    })));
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
function cakes() {
  const every: Entry[] = kind === 'cake' ? cakeList() : all.items.filter((i) => i.kind === 'menu').map((i) => ({ ...i, src: i.photo ? `/photo/${i.photo}` : '', builtIn: false })), list = every.filter((i) => i.hidden !== 2), gone = every.length - list.length;
  const under = (i: Entry) => (kind === 'cake' ? word(i.category) || T('Everyday treat', 'रोज़ की मिठास') : (() => { const c = sectionList().find((x) => x.id === i.category); return c ? T(c.name, c.hi || c.name) : ''; })());
  frame(T('Cakes & menu', 'केक और मेन्यू'), null,
    h('div', { className: 'pills' }, ...([['cake', T('Cake photos', 'केक की फ़ोटो')], ['menu', T('Menu and prices', 'मेन्यू और क़ीमत')]] as const).map(([k, name]) => { const b = h('button', { type: 'button', textContent: name, onclick: () => { kind = k; cakes(); } }); b.setAttribute('aria-pressed', String(k === kind)); return b; })),
    h('p', { className: 'soft', textContent: kind === 'cake' ? T('These are the photos on “Our cakes” and the homepage. Tap one to change it.', 'ये फ़ोटो “हमारे केक” और होमपेज पर दिखती हैं। बदलने के लिए दबाएँ।') : T('Add things people can order, with a price if you like. They appear on the Menu page.', 'जो लोग मँगा सकते हैं वह जोड़ें, चाहें तो क़ीमत भी। ये मेन्यू पेज पर दिखेंगे।') }),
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
  frame(T('Menu sections', 'मेन्यू के हिस्से'), home, h('p', { className: 'soft', textContent: T('Tap a section to change its name or picture, or to take it off the website.', 'नाम या तस्वीर बदलने या वेबसाइट से हटाने के लिए दबाएँ।') }), button(T('+ Add a new section', '+ नया हिस्सा जोड़ें'), () => section({ id: '', name: '', hi: '', own: true, hidden: false })),
    ...sectionList().map((c) => h('button', { type: 'button', className: `card${c.hidden ? ' off' : ''}`, onclick: () => section(c) }, h('div', { className: 'row' }, h('h3', { textContent: T(c.name, c.hi || c.name) }), h('span', { className: 'soft', textContent: c.hidden ? T('Off', 'बंद') : T(`${all.items.filter((i) => i.kind === 'menu' && i.category === c.id && !i.hidden).length} items`, `${all.items.filter((i) => i.kind === 'menu' && i.category === c.id && !i.hidden).length} चीज़ें`) })))));
}
function section(c: Section) {
  const pics = all.settings.pictures ?? {}, now = all.settings.sections ?? {}, old = c.id ? pics[`menu-${c.id}`] ?? '' : '', pic = photoPicker(old ? `/photo/${old}` : ''), name = input(c.name, { maxLength: 40 }), hin = input(c.hi, { maxLength: 40, lang: 'hi' });
  const hide = (on: boolean) => keep({ sections: { ...now, hidden: on ? [...(now.hidden ?? []), c.id] : (now.hidden ?? []).filter((x) => x !== c.id) } }, sectionsPage);
  frame(c.id ? T(c.name, c.hi || c.name) : T('New section', 'नया हिस्सा'), home, pic.row, !old && Boolean(c.id) && h('p', { className: 'soft', textContent: T('It uses the original picture now. Add a photo to change it.', 'अभी पहले वाली तस्वीर लगी है। बदलने के लिए फ़ोटो जोड़ें।') }), h('section', { className: 'card' }, field(T('Name', 'नाम'), name), field(T('Name in Hindi', 'हिन्दी में नाम'), hin)),
    button(T('Save', 'सेव करें'), async () => {
      if (!name.value.trim()) throw new Error(T('Write a name.', 'नाम लिखें।'));
      const photo = await pic.upload(old), id = c.id || `own-${Date.now().toString(36)}`;
      if (!photo && c.own) throw new Error(T('Add a photo first.', 'पहले फ़ोटो जोड़ें।'));
      await keep({ sections: { ...now, names: { ...now.names, [id]: { name: name.value.trim(), hi: hin.value.trim() } }, added: c.id ? now.added ?? [] : [...(now.added ?? []), id] }, ...(photo && { pictures: { ...pics, [`menu-${id}`]: photo } }) }, sectionsPage);
    }),
    Boolean(old) && !c.own && button(T('Bring back the original picture', 'पहले वाली तस्वीर वापस लाएँ'), () => keep({ pictures: Object.fromEntries(Object.entries(pics).filter(([k]) => k !== `menu-${c.id}`)) }, sectionsPage), 'quiet'),
    Boolean(c.id) && button(c.hidden ? T('Put back on the website', 'वेबसाइट पर वापस लाएँ') : T('Take off the website', 'वेबसाइट से हटाएँ'), () => hide(!c.hidden), 'btn second wide'),
    Boolean(c.id) && c.own && button(T('Delete this section', 'यह हिस्सा मिटाएँ'), async () => {
      if (all.items.some((i) => i.kind === 'menu' && i.category === c.id)) throw new Error(T('Move or delete the items in this section first.', 'पहले इस हिस्से की चीज़ें हटाएँ या दूसरी जगह रखें।'));
      if (sure(T('Delete this section?', 'यह हिस्सा मिटाएँ?'))) { const { [c.id]: _gone, ...names } = now.names ?? {}; await keep({ sections: { names, hidden: (now.hidden ?? []).filter((x) => x !== c.id), added: (now.added ?? []).filter((x) => x !== c.id) }, pictures: Object.fromEntries(Object.entries(pics).filter(([k]) => k !== `menu-${c.id}`)) }, sectionsPage); }
    }, 'quiet'));
}
function edit(i: Entry) {
  const cake = i.kind === 'cake', pic = photoPicker(i.src), name = input(i.name, { maxLength: 80 }), nameHi = input(i.name_hi, { maxLength: 80, lang: 'hi' }), about = h('textarea', { rows: 3, maxLength: 400, value: i.about }), aboutHi = h('textarea', { rows: 3, maxLength: 400, value: i.about_hi, lang: 'hi' }), price = cash(i.price), unit = input(i.unit, { maxLength: 40, placeholder: T('1 kg, 1 piece, box of 6', '1 kg, 1 पीस, 6 का डिब्बा') });
  const fresh = !i.id, group = pickOne(cake ? T('What is it for?', 'यह किसके लिए है?') : T('Which part of the menu?', 'मेन्यू के किस हिस्से में?'), fresh ? null : i.category, cake ? occasionList() : sectionChoices());
  const also = choose('', [['', T('No, only the photo', 'नहीं, सिर्फ़ फ़ोटो')], ...sectionChoices()]);
  const front = tick(T('Show on the homepage', 'होमपेज पर दिखाएँ'), i.home), hide = tick(T('Hide from the website', 'वेबसाइट से छिपाएँ'), i.hidden);
  const store = async () => {
    if (!name.value.trim()) throw new Error(T('Write a name.', 'नाम लिखें।'));
    const where = group.get();
    if (where === null) throw new Error(T('Choose where it goes first.', 'पहले चुनें कि यह कहाँ जाएगा।'));
    if (!cake && !sectionList().some((c) => c.id === where)) throw new Error(T('Choose where it goes first.', 'पहले चुनें कि यह कहाँ जाएगा।'));
    const photo = await pic.upload(i.photo);
    if (cake && !photo && !i.builtIn) throw new Error(T('Add a photo first.', 'पहले फ़ोटो जोड़ें।'));
    const body = { id: i.id, kind: i.kind, category: where, name: name.value, name_hi: nameHi.value, about: about.value, about_hi: aboutHi.value, price: amount(price), unit: unit.value, photo, home: front.box.checked, hidden: hide.box.checked ? 1 : 0 };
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
    h('details', {}, h('summary', { textContent: T('Add Hindi words', 'हिन्दी में भी लिखें') }), field(T('Name in Hindi', 'हिन्दी में नाम'), nameHi), field(T('Description in Hindi', 'हिन्दी में जानकारी'), aboutHi)), cake && fresh && field(T('Also add it to the menu?', 'मेन्यू में भी जोड़ें?'), also), cake && front.row, hide.row),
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
function website() {
  const waiting = all.reviews.filter((r) => !r.shown).length, list: [string, string, () => void][] = [
    [T('📢 Announcement', '📢 सूचना'), T('A line across the top, like “Closed on Monday”', 'सबसे ऊपर एक लाइन, जैसे “सोमवार को बंद”'), news], [T('📅 Full days', '📅 भरे हुए दिन'), T('Days you cannot take more cakes', 'जिन दिनों और केक नहीं ले सकते'), fullDays], [T('💰 UPI payment', '💰 UPI भुगतान'), all.settings.upi || T('Not set up yet', 'अभी सेट नहीं है'), payment],
    [T('⭐ Reviews', '⭐ रिव्यू'), waiting ? T(`${waiting} waiting for you`, `${waiting} आपके इंतज़ार में`) : T('Choose which ones to show', 'चुनें कौन-से दिखाने हैं'), reviews], [T('🍰 Flavours', '🍰 फ़्लेवर'), T('The choices in the cake form', 'केक फ़ॉर्म के विकल्प'), flavourList], [T('🎉 Festival look', '🎉 त्योहार की सजावट'), festivalNow(), festive], [T('💡 From idea to cake', '💡 आइडिया से केक तक'), T('A customer’s idea beside your cake', 'ग्राहक का आइडिया और आपका केक साथ में'), stories], [T('⚖️ Cake size guide', '⚖️ केक साइज़ गाइड'), T(`1 kg is enough for ${all.settings.perKg ?? 10} people`, `1 किलो ${all.settings.perKg ?? 10} लोगों के लिए`), sizeGuide], [T('🖼️ Pictures', '🖼️ तस्वीरें'), T('Homepage, Shruti and menu pictures', 'होमपेज, श्रुति और मेन्यू की तस्वीरें'), pictures], [T('✏️ Words', '✏️ शब्द'), T('Titles, about Shruti, opening hours', 'शीर्षक, श्रुति के बारे में, समय'), words], [T('❓ Questions', '❓ सवाल-जवाब'), T('Change, add or delete answers', 'जवाब बदलें, जोड़ें या हटाएँ'), questions], [T('🔔 Phone alerts', '🔔 फ़ोन पर सूचना'), alertsOn ? T('On', 'चालू') : T('Off', 'बंद'), alerts]];
  frame(T('Website', 'वेबसाइट'), null, ...list.map(([name, about, open]) => h('button', { type: 'button', className: 'card', onclick: () => go(open) }, h('h3', { textContent: name }), h('span', { className: 'soft', textContent: about }))), h('a', { className: 'btn second wide', href: '/', target: '_blank', textContent: T('See my website', 'मेरी वेबसाइट देखें') }));
}
const keep = (body: Settings, then: () => void = close) => save('settings', body, T('Saved. It is on the website now.', 'सेव हो गया। अब वेबसाइट पर है।')).then(then);
function news() {
  const en = input(all.settings.news, { maxLength: 140 }), hin = input(all.settings.newsHi, { maxLength: 140, lang: 'hi' });
  frame(T('Announcement', 'सूचना'), home, h('section', { className: 'card' }, field(T('What do you want to say?', 'क्या बताना है?'), en, T('Leave empty to remove it.', 'हटाने के लिए ख़ाली छोड़ दें।')), field(T('The same in Hindi (optional)', 'यही हिन्दी में (ज़रूरी नहीं)'), hin)), button(T('Save', 'सेव करें'), () => keep({ news: en.value.trim(), newsHi: hin.value.trim() })));
}
function fullDays() {
  const days = [...(all.settings.fullDates ?? [])].filter((d) => d >= all.today).sort(), day = input('', { type: 'date', min: all.today });
  frame(T('Full days', 'भरे हुए दिन'), home, h('section', { className: 'card' }, h('p', { textContent: T('Customers cannot choose these days.', 'ग्राहक ये दिन नहीं चुन सकते।') }), field(T('Add a day', 'दिन जोड़ें'), day), button(T('Mark as full', 'भरा हुआ करें'), () => { if (!day.value) throw new Error(T('Choose a day.', 'दिन चुनें।')); return keep({ fullDates: [...new Set([...days, day.value])] }, fullDays); })),
    h('div', { className: 'days' }, ...days.map((d) => button(`${near(d)}  ✕`, () => keep({ fullDates: days.filter((x) => x !== d) }, fullDays), ''))), days.length > 0 && h('p', { className: 'soft', textContent: T('Tap a day to open it again.', 'दिन फिर खोलने के लिए दबाएँ।') }));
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
  frame(T('Pictures', 'तस्वीरें'), home, h('p', { className: 'soft', textContent: T('Tap a place to change its picture.', 'तस्वीर बदलने के लिए जगह चुनें।') }), ...places.map(([key, name]) => h('button', { type: 'button', className: 'card', onclick: () => {
    const pic = photoPicker(now[key] ? `/photo/${now[key]}` : '');
    frame(name, home, pic.row, button(T('Save', 'सेव करें'), async () => { const id = await pic.upload(now[key] ?? ''); if (!id) throw new Error(T('Choose a photo first.', 'पहले फ़ोटो चुनें।')); await keep({ pictures: { ...now, [key]: id } }, pictures); }), Boolean(now[key]) && button(T('Bring back the original picture', 'पहले वाली तस्वीर वापस लाएँ'), () => keep({ pictures: Object.fromEntries(Object.entries(now).filter(([k]) => k !== key)) }, pictures), 'quiet'));
  } }, h('div', { className: 'row' }, h('h3', { textContent: name }), now[key] ? h('img', { className: 'thumb', src: `/photo/${now[key]}`, alt: '' }) : h('span', { className: 'soft', textContent: T('Original', 'पहले वाली') })))));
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
  frame(T('Reviews', 'रिव्यू'), home, !all.reviews.length && h('p', { className: 'card soft', textContent: T('Customers can write a review after you mark their order “Handed over”.', 'ऑर्डर “सौंप दिया” होने के बाद ग्राहक रिव्यू लिख सकते हैं।') }), ...all.reviews.map((r) => h('section', { className: 'card' }, h('div', { className: 'row' }, h('h3', { textContent: r.name }), h('span', { textContent: '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars), ariaLabel: `${r.stars}/5` })), h('p', { textContent: r.text || T('(no words)', '(कोई शब्द नहीं)') }), h('div', { className: 'two-up' }, button(r.shown ? T('Take off website', 'वेबसाइट से हटाएँ') : T('Show on website', 'वेबसाइट पर दिखाएँ'), async () => { await save('review', { id: r.id, shown: !r.shown }); reviews(); }, r.shown ? 'btn second' : 'btn'), button(T('Delete', 'मिटाएँ'), async () => { if (sure(T('Delete this review?', 'यह रिव्यू मिटाएँ?'))) { await save('review-delete', { id: r.id }); reviews(); } }, 'quiet')))));
}

/* ---------- customers ---------- */
function people() {
  const soon = all.orders.filter((o) => { if (!o.remind || o.status !== 'done') return false; const d = daysTo(`${Number(o.due.slice(0, 4)) + 1}${o.due.slice(4)}`); return d >= 0 && d <= 21; });
  const find = input('', { type: 'search', placeholder: T('Name or number', 'नाम या नंबर') }), list = h('div', { className: 'page', style: 'padding:0' });
  const paint = () => { const q = find.value.trim().toLowerCase(); list.replaceChildren(...all.customers.filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q.replace(/\D/g, '') || '-')).slice(0, 60).map((c) => h('button', { type: 'button', className: 'card', onclick: () => go(() => person(c.id)) }, h('div', { className: 'row' }, h('h3', { textContent: c.name }), h('span', { className: 'soft', textContent: T(`${c.orders} order${c.orders === 1 ? '' : 's'}`, `${c.orders} ऑर्डर`) }))))); };
  find.addEventListener('input', paint); paint();
  frame(T('Customers', 'ग्राहक'), null, soon.length > 0 && h('section', { className: 'card' }, h('h2', { textContent: T('Celebrations coming up', 'आने वाले ख़ास दिन') }), h('p', { className: 'soft', textContent: T('They asked for a message this year.', 'इन्होंने इस साल मैसेज माँगा था।') }), ...soon.map((o) => h('div', { className: 'row' }, h('span', { textContent: `${o.name}: ${word(o.details.occasion ?? '')}, ${o.due.slice(8)}/${o.due.slice(5, 7)}` }), h('a', { className: 'btn', href: whatsappLink(o.phone, o.lang === 'hi' ? `नमस्ते ${o.name}, पिछले साल आपने हमसे केक लिया था। वह ख़ास दिन फिर आ रहा है। इस बार भी केक बनाएँ?\n${location.origin}/hi/custom-cakes/\n\nDessert Delights` : `Hello ${o.name}, you ordered a cake from us last year, and the day is coming again. Shall we make one this time too?\n${location.origin}/custom-cakes/\n\nDessert Delights`), textContent: T('Message', 'मैसेज') })))),
    all.customers.length > 0 ? field(T('Find a customer', 'ग्राहक खोजें'), find) : h('p', { className: 'card soft', textContent: T('Customers are saved here when they order.', 'ऑर्डर करने पर ग्राहक यहाँ अपने आप जुड़ते हैं।') }), list,
    h('a', { className: 'btn second wide', href: '/api/owner/backup', textContent: T('Download a backup', 'बैकअप डाउनलोड करें') }), h('p', { className: 'small', textContent: T('The file has customer numbers in it. Keep it private.', 'इस फ़ाइल में ग्राहकों के नंबर हैं। इसे निजी रखें।') }), button(T('Sign out', 'साइन आउट'), async () => { await turnOff().catch(() => {}); await send('logout', {}); signIn(); }, 'quiet'));
}
function person(id: number) {
  const c = all.customers.find((x) => x.id === id);
  if (!c) return close();
  frame(c.name, home, h('section', { className: 'card' }, h('div', { className: 'two-up' }, h('a', { className: 'btn', href: `https://wa.me/${c.phone}`, textContent: 'WhatsApp' }), h('a', { className: 'btn second', href: `tel:+${c.phone}`, textContent: T('Call', 'कॉल करें') })), h('p', { textContent: `+${c.phone.slice(0, 2)} ${c.phone.slice(2, 7)} ${c.phone.slice(7)}` }), h('p', { textContent: T(`Paid so far: ${rupees(c.spent ?? 0)}`, `अब तक भुगतान: ${rupees(c.spent ?? 0)}`) })),
    ...all.orders.filter((o) => o.customer === id).map((o) => h('button', { type: 'button', className: 'card', onclick: () => order(o.id) }, h('div', { className: 'row' }, h('h3', { textContent: `${orderNo(o.id)} · ${near(o.due)}` }), h('span', { className: `tag ${o.status}`, textContent: stepName(o.status) })), h('span', { className: 'soft', textContent: what(o) }))),
    button(T('Delete this customer and their orders', 'ग्राहक और उनके ऑर्डर मिटाएँ'), async () => { if (sure(T('This cannot be undone. Delete everything about this customer?', 'यह वापस नहीं होगा। इस ग्राहक का सब कुछ मिटाएँ?'))) { await save('customer-delete', { id }, T('Deleted', 'मिटा दिया')); close(); } }, 'quiet'));
}

/* ---------- start ---------- */
function signIn() {
  const key = input('', { type: 'password', autocomplete: 'current-password', name: 'password' }), form = h('form', { className: 'enter' }, h('img', { src: '/icon-192.png', alt: '' }), h('h1', { textContent: T('My bakery', 'मेरी बेकरी'), style: 'text-align:center' }), h('input', { hidden: true, name: 'username', autocomplete: 'username', value: 'bakery' }), field(T('Password', 'पासवर्ड'), key), h('button', { className: 'btn wide', textContent: T('Sign in', 'साइन इन') }), h('p', { className: 'small', textContent: T('This phone stays signed in for 6 months.', 'यह फ़ोन 6 महीने तक साइन इन रहेगा।') }));
  form.addEventListener('submit', async (e) => { e.preventDefault(); try { await send('login', { key: key.value }); await load(); } catch (x) { toast((x as Error).message, true); } });
  app.replaceChildren(h('main', {}, form));
}
async function load() { all = await send('all'); alertsOn = canAlert && Notification.permission === 'granted' && Boolean(await phoneNow().catch(() => null)); home(); }
// New orders appear by themselves while a main tab is open. Inner screens are left alone, so nothing typed is lost.
const refresh = async () => { if (!all || document.hidden || back || document.querySelector('.enter')) return; const before = badge(), typing = document.activeElement instanceof HTMLInputElement; const fresh = await send('all').catch(() => null); if (!fresh || back || typing) return; const at = scrollY; all = fresh; home(); scrollTo(0, at); if (badge() > before) toast(T('Something new needs you', 'कुछ नया आया है')); };
setInterval(refresh, 60_000);
document.addEventListener('visibilitychange', refresh);
document.documentElement.lang = hi ? 'hi' : 'en-IN';
app.append(h('p', { className: 'enter soft', textContent: T('Opening…', 'खुल रहा है…') }));
load().catch((e: Error) => { if (!document.querySelector('form.enter')) app.replaceChildren(h('div', { className: 'enter' }, h('p', { textContent: e.message }), button(T('Try again', 'फिर कोशिश करें'), () => location.reload()))); });
