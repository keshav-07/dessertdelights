import { deliveryFee, spotOf, tripTo } from '../src/lib/delivery.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import service, { today, type Database } from '../worker/index.ts';
import { byDay, spentOn, tidy, totals } from '../src/lib/money.ts';
import { cakesIn, toBuy } from '../src/lib/shopping.ts';
import { cleanPhone, dueNow, kilosIn, similar, closedNotice, upiLink, weekday } from '../src/lib/shop.ts';
import { cancelReasons, offerMessage, stepMessage, wishMessage } from '../src/lib/messages.ts';

/** The same database engine Cloudflare uses, in memory. */
function database(): Database {
  const db = new DatabaseSync(':memory:');
  const folder = new URL('../migrations/', import.meta.url);
  for (const file of readdirSync(folder).sort()) db.exec(readFileSync(new URL(file, folder), 'utf8'));
  const prepare = (sql: string, values: any[] = []): any => ({
    bind: (...v: unknown[]) => prepare(sql, v.map((x) => (x instanceof ArrayBuffer ? new Uint8Array(x) : x))),
    first: async () => db.prepare(sql).get(...values) ?? null, all: async () => ({ results: db.prepare(sql).all(...values) }), run: async () => db.prepare(sql).run(...values),
  });
  return { prepare, batch: async (list) => { for (const s of list) await s.run(); } };
}
const site = 'https://bakery.test', ADMIN_KEY = 'correct-horse-battery';
function shop() {
  const env = { DB: database(), ADMIN_KEY };
  const call = async (path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const r = await service.fetch(new Request(site + path, body === undefined ? { headers } : { method: 'POST', headers: { Origin: site, 'Content-Type': 'application/json', ...headers }, body: body instanceof Uint8Array ? body as any : JSON.stringify(body) }), env);
    const raw = await r.text();
    return { status: r.status, headers: r.headers, raw, data: r.headers.get('Content-Type')?.includes('json') ? JSON.parse(raw) : null };
  };
  const signIn = async () => ({ Cookie: (await call('/api/owner/login', { key: ADMIN_KEY })).headers.get('Set-Cookie')!.split(';')[0]! });
  return { env, call, signIn };
}
const soon = today(Date.now() + 5 * 86_400_000);
const order = { customer: 'Asha', phone: '98765 43210', due: soon, lang: 'en', details: { occasion: 'Birthday', flavour: 'Rasmalai', evil: 'x' } };

test('an order goes from website to handed over, with payment and a review', async () => {
  const { call, signIn } = shop();
  const placed = await call('/api/orders', order);
  assert.equal(placed.status, 201); assert.equal(placed.data.no, 'DD-1001');
  const mine = { 'X-Order': placed.data.token };
  assert.equal((await call('/api/order', undefined, mine)).data.status, 'new');
  assert.equal((await call('/api/order/paid', { ref: '1' }, mine)).status, 409);
  const me = await signIn();
  await call('/api/owner/settings', { upi: 'bakery@okaxis' }, me);
  let all = (await call('/api/owner/order', { id: 1, price: 1200, advance: 500, status: 'quoted' }, me)).data;
  assert.equal(all.orders[0].status, 'quoted'); assert.deepEqual(all.orders[0].details, { occasion: 'Birthday', flavour: 'Rasmalai' });
  assert.equal((await call('/api/order/accept', {}, mine)).status, 409, 'the advance comes first');
  assert.equal((await call('/api/order/paid', { ref: '412345678901' }, mine)).data.paid, 0, 'a claim is not a payment');
  await call('/api/owner/order', { id: 1, received: 500, status: 'confirmed' }, me);
  assert.equal((await call('/api/order/review', { stars: 5 }, mine)).status, 409);
  await call('/api/owner/order', { id: 1, received: 700, status: 'done' }, me);
  const seen = (await call('/api/order', undefined, mine)).data;
  assert.equal(seen.paid, 1200); assert.equal(seen.claim, ''); assert.equal(seen.upi, 'bakery@okaxis');
  assert.equal((await call('/api/order/review', { stars: 5, text: 'Lovely' }, mine)).data.reviewed, true);
  assert.equal((await call('/api/site')).data.reviews.length, 0, 'the owner approves first');
  await call('/api/owner/review', { id: 1, shown: true }, me);
  assert.equal((await call('/api/site')).data.reviews[0].text, 'Lovely');
});
test('strangers cannot reach the owner side or read orders', async () => {
  const { call, signIn, env } = shop();
  await call('/api/orders', order);
  for (const path of ['all', 'backup']) assert.equal((await call(`/api/owner/${path}`)).status, 401);
  for (const path of ['order', 'item', 'settings', 'customer-delete', 'photo']) assert.equal((await call(`/api/owner/${path}`, { id: 1 })).status, 401);
  assert.equal((await call('/api/owner/all', undefined, { Cookie: `__Host-dd=${'a'.repeat(64)}` })).status, 401);
  assert.equal((await call('/api/order')).status, 404); assert.equal((await call('/api/order', undefined, { 'X-Order': '1' })).status, 404);
  const nosy = await call('/api/orders', { ...order, customer: 'Nosy' });
  assert.equal((await call('/api/order', undefined, { 'X-Order': nosy.data.token })).data.name, 'Nosy');
  assert.equal((await call('/api/orders', order, { Origin: 'https://evil.test' })).status, 403);
  const me = await signIn();
  assert.equal((await call('/api/owner/all', undefined, me)).status, 200);
  await call('/api/owner/settings', { upi: 'a@bank', texts: { a: { en: 'x' } } }, me);
  assert.doesNotMatch((await call('/api/site')).raw, /a@bank|98765|Asha/);
  env.ADMIN_KEY = 'a-new-password-here';
  assert.equal((await call('/api/owner/all', undefined, me)).status, 401, 'a new password signs everyone out');
});
test('password guessing and order spam are slowed down', async () => {
  const { call } = shop();
  for (let i = 0; i < 8; i++) assert.equal((await call('/api/owner/login', { key: 'guess' })).status, 401);
  assert.equal((await call('/api/owner/login', { key: ADMIN_KEY })).status, 429);
  for (let i = 0; i < 6; i++) assert.equal((await call('/api/orders', order)).status, 201);
  assert.equal((await call('/api/orders', order)).status, 429);
});
test('no owner password means nobody gets in', async () => {
  const { call, env } = shop();
  env.ADMIN_KEY = '';
  assert.equal((await call('/api/owner/login', { key: '' })).status, 503);
});
test('bad orders are turned away, in the right language', async () => {
  const { call, signIn } = shop();
  assert.match((await call('/api/orders', { ...order, phone: '123' })).data.error, /10-digit/);
  assert.match((await call('/api/orders', { ...order, customer: ' ', lang: 'hi' })).data.error, /नाम/);
  assert.equal((await call('/api/orders', { ...order, due: '2020-01-01' })).status, 400);
  assert.equal((await call('/api/orders', { ...order, due: '2027-02-31' })).status, 400);
  await call('/api/owner/settings', { fullDates: [soon] }, await signIn());
  assert.match((await call('/api/orders', order)).data.error, /fully booked/);
});
test('the owner adds a cake with a photo, edits it and removes a customer', async () => {
  const { call, signIn } = shop(), me = await signIn();
  const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3]);
  const { id } = (await call('/api/owner/photo', jpeg, me)).data;
  const shown = await call(`/photo/${id}`);
  assert.equal(shown.headers.get('Content-Type'), 'image/jpeg');
  assert.equal((await call('/api/owner/photo', new TextEncoder().encode('<svg onload=x>') as Uint8Array, me)).status, 415);
  await call('/api/owner/item', { id: 'new-one', kind: 'cake', name: 'Mango cake', photo: id, price: 650 }, me);
  await call('/api/owner/item', { id: 'new-one', kind: 'cake', name: 'Mango dream', photo: id, price: 700 }, me);
  const { items } = (await call('/api/site')).data;
  assert.equal(items.length, 1); assert.equal(items[0].name, 'Mango dream');
  assert.equal((await call('/api/owner/item', { name: 'x', price: -5 }, me)).status, 400);
  await call('/api/orders', order);
  const after = (await call('/api/owner/customer-delete', { id: 1 }, me)).data;
  assert.equal(after.orders.length + after.customers.length, 0);
});
test('alerts reach her phone, signed, without holding up or leaking the order', async () => {
  const { call, signIn, env } = shop(), me = await signIn(), sent: { url: string; init: any }[] = [], real = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: any) => { sent.push({ url, init }); return new Response(null, { status: sent.length > 2 ? 410 : 201 }); }) as any;
  try {
    const phone = 'https://fcm.googleapis.com/fcm/send/abc', settle = () => new Promise((r) => setTimeout(r, 50));
    for (const bad of ['https://evil.test/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.test/', 'https://127.0.0.1/']) assert.equal((await call('/api/owner/phone', { endpoint: bad }, me)).status, 400);
    assert.equal((await call('/api/owner/phone', { endpoint: phone })).status, 401);
    const { key } = (await call('/api/owner/alert-key', undefined, me)).data;
    await call('/api/owner/phone', { endpoint: phone }, me);
    await call('/api/orders', order); await settle();
    assert.equal(sent.length, 2); assert.equal(sent[1]!.init.body, undefined);
    const [, head, body, signed, pub] = sent[1]!.init.headers.Authorization.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/)!;
    assert.equal(pub, key); assert.equal(JSON.parse(Buffer.from(body, 'base64url').toString()).aud, 'https://fcm.googleapis.com');
    const check = await crypto.subtle.importKey('raw', Buffer.from(key, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, check, Buffer.from(signed, 'base64url'), new TextEncoder().encode(`${head}.${body}`)));
    assert.equal((await call('/api/owner/alerts')).status, 401);
    assert.match((await call('/api/owner/alerts', undefined, me)).data[0].en, /DD-1001: Asha/);
    assert.doesNotMatch((await call('/api/owner/backup', undefined, me)).raw, /"priv"/);
    await call('/api/owner/order', { id: 1, status: 'confirmed', due: today(), time: '17:30' }, me);
    await service.scheduled(null, env); assert.match((await call('/api/owner/alerts', undefined, me)).data[0].en, /today: 1/);
    await call('/api/orders', order); await settle(); assert.equal(sent.length, 3, 'a phone that turned alerts off is forgotten');
  } finally { globalThis.fetch = real; }
});
test('deleting: the bin can be undone, a deleted order is gone and its number is never reused', async () => {
  const { call, signIn } = shop(), me = await signIn();
  await call('/api/owner/item', { id: 'heartrose', kind: 'cake', name: 'Secret', hidden: 2 }, me);
  assert.deepEqual((await call('/api/site')).data.items, [{ id: 'heartrose', kind: 'cake', hidden: 1 }]);
  await call('/api/owner/item', { id: 'heartrose', kind: 'cake', name: 'Back', hidden: 0 }, me);
  assert.equal((await call('/api/site')).data.items[0].name, 'Back');
  const { token } = (await call('/api/orders', order)).data;
  assert.equal((await call('/api/owner/order-delete', { id: 1 }, me)).data.orders.length, 0);
  assert.equal((await call('/api/order', undefined, { 'X-Order': token })).status, 404);
  assert.equal((await call('/api/orders', order)).data.no, 'DD-1002');
});
test('phone numbers, payments and messages', () => {
  for (const p of ['98765 43210', '+91 98765-43210', '09876543210', '919876543210']) assert.equal(cleanPhone(p), '919876543210');
  for (const p of ['12345', '5876543210', '']) assert.equal(cleanPhone(p), '');
  const owed = { status: 'quoted' as const, price: 1000, advance: 300, paid: 0 };
  assert.equal(dueNow(owed), 300); assert.equal(dueNow({ ...owed, paid: 300 }), 700); assert.equal(dueNow({ ...owed, price: null, advance: 0 }), 0); assert.equal(dueNow({ ...owed, status: 'ready' }), 1000);
  assert.equal(upiLink({ upi: 'a@b', payee: 'D D', amount: 300, no: 'DD-1001' }), 'upi://pay?pa=a%40b&pn=D%20D&am=300.00&cu=INR&tn=DD-1001');
  const o = { id: 1, name: 'Asha', status: 'quoted' as const, price: 1200, advance: 500, paid: 0, note: '' };
  assert.match(stepMessage(o, 'https://x.test', 'en', '2 January'), /₹1,200[^]*₹500\* in advance/);
  assert.match(stepMessage({ ...o, status: 'ready', paid: 500 }, 'https://x.test', 'hi', '2 जनवरी'), /बाक़ी: \*₹700/);
  // Nobody is asked for an advance twice, or for one the owner set to 0.
  const say = (x: object, fresh = '') => stepMessage({ ...o, note: 'Pay advance and share ss', ...x }, 'https://x.test', 'en', '2 January', fresh), begging = /advance|share ss|Please pay/i;
  assert.match(say({}), /₹500\* in advance[^]*share ss/); assert.match(say({ paid: 200 }), /Received: ₹200[^]*₹300\* more/);
  for (const paid of [0, 500, 1200]) for (const status of ['confirmed', 'baking', 'ready', 'done', 'cancelled']) assert.doesNotMatch(say({ status, paid }), begging, `${status} ${paid}`);
  assert.doesNotMatch(say({ paid: 500 }), begging); assert.doesNotMatch(say({ advance: 0, note: '' }), begging); assert.match(say({ status: 'confirmed', paid: 500 }), /Received: ₹500/);
  assert.match(say({ status: 'confirmed' }, 'Come at 5'), /Come at 5/);
  // Ready: what is left, where to collect, and no shop address for a delivery.
  assert.match(say({ status: 'ready', paid: 500, what: 'Mango, 1 Pound' }), /Mango, 1 Pound\nLeft to pay: \*₹700\*[^]*Gajadhar Bhagat Road/); assert.match(say({ status: 'ready', paid: 1200 }), /Paid in full/); assert.doesNotMatch(say({ status: 'ready', delivery: true }), /Gajadhar|directions/);
  assert.match(say({ status: 'cancelled', paid: 500 }), /about the ₹500/); for (const r of cancelReasons) { const text = say({ status: 'cancelled', theirs: r.theirs }, r.en); assert.ok(text.includes(r.en)); assert.equal(/another date/.test(text), !r.theirs, r.id); }
  for (const lang of ['en', 'hi'] as const) for (const status of ['new', 'quoted', 'confirmed', 'baking', 'ready', 'done', 'cancelled'] as const) for (const paid of [0, 500, 1200]) {
    const text = stepMessage({ ...o, status, paid }, 'https://x.test', lang, 'Saturday'); assert.doesNotMatch(text, /undefined|null|NaN|false|\n\n\n/); assert.ok((status === 'cancelled' || text.includes('https://x.test')) && text.length < 360 && text.endsWith('Dessert Delights'));
  }
  for (const text of [wishMessage(o, true, 'https://x.test', 'en', 'Saturday'), wishMessage(o, false, 'https://x.test', 'hi', 'शनिवार'), offerMessage(o, 'https://x.test', 'en')]) assert.match(text, /https:\/\/x\.test/);
});

test('festival looks come and go by date, and the owner can overrule them', async () => {
  const { festivalFor } = await import('../src/lib/festival.ts');
  assert.equal(festivalFor('2026-12-28')?.id, 'newyear'); assert.equal(festivalFor('2027-01-02')?.id, 'newyear'); assert.equal(festivalFor('2027-01-04'), null);
  assert.equal(festivalFor('2027-10-29')?.id, 'diwali'); assert.equal(festivalFor('2028-10-29'), null); assert.equal(festivalFor('2027-12-25')?.id, 'christmas');
  assert.equal(festivalFor('2026-12-28', 'off'), null); assert.equal(festivalFor('2027-05-01', { id: 'holi', until: '2027-05-02' })?.id, 'holi'); assert.equal(festivalFor('2027-05-03', { id: 'holi', until: '2027-05-02' }), null);
  for (const [day, id] of [['2027-01-26', 'republic'], ['2027-08-15', 'independence'], ['2027-08-17', 'rakhi'], ['2027-08-25', 'janmashtami'], ['2027-05-09', 'mother'], ['2027-06-20', 'father'], ['2027-08-01', 'friend'], ['2028-01-26', 'republic'], ['2028-05-14', 'mother'], ['2027-11-04', 'chhath']] as const) assert.equal(festivalFor(day)?.id, id, day);
});

test('weekly days off close by themselves, and one of them can be opened', async () => {
  const { call, signIn } = shop(), me = await signIn();
  await call('/api/owner/settings', { daysOff: [weekday(soon)] }, me);
  assert.match((await call('/api/orders', order)).data.error, /closed that day/);
  assert.deepEqual((await call('/api/site')).data.daysOff, [weekday(soon)]);
  await call('/api/owner/settings', { openDates: [soon] }, me);
  assert.equal((await call('/api/orders', order)).status, 201);
  assert.equal((await call('/api/owner/settings', { daysOff: [0, 1, 2, 3, 4, 5, 6] }, me)).status, 400);
});
test('a customer adds photos to an order, and only to their own', async () => {
  const { call, signIn, env } = shop(), me = await signIn(), jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3]);
  const mine = { 'X-Order': (await call('/api/orders', order)).data.token };
  assert.equal((await call('/api/order/photo', jpeg)).status, 404);
  assert.equal((await call('/api/order/photo', jpeg, { ...mine, Origin: 'https://evil.test' })).status, 403);
  assert.equal((await call('/api/order/photo', new TextEncoder().encode('<svg>') as Uint8Array, mine)).status, 415);
  assert.equal((await call('/api/order/photo', new Uint8Array(600_001).fill(0xff), mine)).status, 415);
  for (let i = 1; i <= 3; i++) assert.equal((await call('/api/order/photo', jpeg, mine)).data.pics.length, i);
  assert.equal((await call('/api/order/photo', jpeg, mine)).status, 409);
  const cake = (await call('/api/owner/photo', jpeg, me)).data.id, [first] = (await call('/api/owner/all', undefined, me)).data.orders[0].pics;
  await call('/api/owner/order', { id: 1, status: 'ready', cake, cost: 300 }, me);
  const seen = (await call('/api/order', undefined, mine)).data;
  assert.equal(seen.cake, cake); assert.equal('cost' in seen, false, 'the customer never sees her cost');
  assert.equal((await call('/api/order/photo', jpeg, mine)).status, 409, 'baking has started');
  // The nightly tidy keeps photos in use, and lets old customer photos go.
  await env.DB.prepare("UPDATE photos SET created = '2020-01-01'").run(); await service.scheduled(null, env);
  assert.equal((await call(`/photo/${first}`)).status, 200); assert.equal((await call(`/photo/${cake}`)).status, 200);
  await env.DB.prepare("UPDATE orders SET status = 'done', due = '2020-01-01'").run(); await service.scheduled(null, env);
  assert.equal((await call(`/photo/${first}`)).status, 404); assert.equal((await call(`/photo/${cake}`)).status, 200);
  await call('/api/owner/order-delete', { id: 1 }, me);
  assert.equal((await call(`/photo/${cake}`)).status, 404, 'a deleted order takes its photos along');
});
test('a customer asks for another day, and nothing moves until the owner agrees', async () => {
  const { call, signIn } = shop(), me = await signIn(), later = today(Date.now() + 9 * 86_400_000), full = today(Date.now() + 10 * 86_400_000);
  const mine = { 'X-Order': (await call('/api/orders', order)).data.token };
  await call('/api/owner/settings', { fullDates: [full] }, me);
  assert.match((await call('/api/order/change', { due: full }, mine)).data.error, /fully booked/);
  assert.match((await call('/api/order/change', { due: soon }, mine)).data.error, /what to change/);
  assert.equal((await call('/api/order/change', { due: '' }, mine)).status, 400);
  const asked = (await call('/api/order/change', { due: later, time: '17:30', note: 'Guests come "late"' }, mine)).data;
  assert.equal(asked.due, soon); assert.equal(asked.wish.due, later);
  await call('/api/owner/order', { id: 1, wish: 'no' }, me);
  let seen = (await call('/api/order', undefined, mine)).data; assert.equal(seen.due, soon); assert.equal(seen.wish.answer, 'no');
  await call('/api/order/change', { due: later, time: '17:30' }, mine); await call('/api/owner/order', { id: 1, wish: 'yes' }, me);
  seen = (await call('/api/order', undefined, mine)).data; assert.equal(seen.due, later); assert.equal(seen.details.time, '17:30'); assert.equal(seen.details.flavour, 'Rasmalai');
  await call('/api/owner/order', { id: 1, status: 'baking' }, me);
  assert.equal((await call('/api/order/change', { due: soon }, mine)).status, 409);
});
test('notes and ready replies stay private', async () => {
  const { call, signIn } = shop(), me = await signIn(), { token } = (await call('/api/orders', order)).data;
  assert.equal((await call('/api/owner/customer', { id: 1, note: 'less sweet' })).status, 401);
  assert.equal((await call('/api/owner/customer', { id: 1, note: 'likes less sweet' }, me)).data.customers[0].note, 'likes less sweet');
  await call('/api/owner/settings', { replies: [{ name: 'Where', en: 'secret reply', hi: '' }] }, me);
  assert.equal((await call('/api/owner/settings', { replies: [{ name: '', en: 'x', hi: '' }] }, me)).status, 400);
  assert.doesNotMatch((await call('/api/site')).raw + (await call('/api/order', undefined, { 'X-Order': token })).raw, /less sweet|secret reply/);
});
test('the price helper finds cakes like this one', () => {
  assert.equal(kilosIn('2 kg'), 2); assert.equal(kilosIn('30 people, about 4 kg', 8), 4); assert.equal(kilosIn('25 लोग', 10), 2.5); assert.equal(kilosIn('500 gm'), 0.5); assert.equal(kilosIn('big'), 0); assert.equal(kilosIn(undefined), 0);
  const o = (id: number, size: string, flavour: string, price: number | null, status: 'new' | 'done' | 'quoted' = 'done') => ({ id, price, status, due: '2026-12-01', details: { size, flavour } });
  const past = [o(1, '1 kg', 'Rasmalai', 900), o(2, '2 kg', 'Rasmalai', 1700), o(3, '2 kg', 'Mango', 1500), o(4, '2 kg', 'Rasmalai', 9999, 'quoted'), o(5, '', '', 100)];
  assert.deepEqual(similar(o(9, '2 kg', 'Rasmalai', null, 'new'), past).map((x) => x.id), [2, 1, 3]);
  assert.deepEqual(similar(o(9, '', '', null, 'new'), past), []);
});
test('the owner sends pictures back, and the customer says which one', async () => {
  const { call, signIn, env } = shop(), me = await signIn(), jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3]);
  const mine = { 'X-Order': (await call('/api/orders', order)).data.token };
  const [a, b] = [(await call('/api/owner/photo', jpeg, me)).data.id, (await call('/api/owner/photo', jpeg, me)).data.id];
  assert.equal((await call('/api/owner/order', { id: 1, offer: { pics: [a] } })).status, 401);
  assert.equal((await call('/api/owner/order', { id: 1, offer: { pics: ['../x'] } }, me)).status, 400);
  assert.equal((await call('/api/owner/order', { id: 1, offer: { pics: [a, a, b, b] } }, me)).status, 400);
  assert.equal((await call('/api/order/like', { pic: a }, mine)).status, 409, 'nothing was sent yet');
  await call('/api/owner/order', { id: 1, offer: { pics: [a, b], words: 'Like this?' } }, me);
  assert.deepEqual((await call('/api/order', undefined, mine)).data.offer, { pics: [a, b], words: 'Like this?', liked: '' });
  assert.equal((await call('/api/order/like', { pic: b }, mine)).data.offer.liked, b);
  assert.equal((await call('/api/owner/order', { id: 1, price: 900 }, me)).data.orders[0].offer.liked, b, 'other changes keep the answer');
  await env.DB.prepare("UPDATE photos SET created = '2020-01-01'").run(); await service.scheduled(null, env);
  assert.equal((await call(`/photo/${b}`)).status, 200, 'pictures in use stay');
  assert.equal((await call('/api/owner/order', { id: 1, offer: { pics: [a], words: '' } }, me)).data.orders[0].offer.liked, '');
  await call('/api/owner/order-delete', { id: 1 }, me);
  assert.equal((await call(`/photo/${a}`)).status, 404, 'a deleted order takes them along');
});
test('enough money books the order, and part of it does not', async () => {
  const { call, signIn } = shop(), me = await signIn(); await call('/api/orders', order);
  const set = async (body: object) => (await call('/api/owner/order', { id: 1, ...body }, me)).data.orders[0];
  await set({ price: 1200, advance: 500, status: 'quoted' });
  assert.equal((await set({ received: 200 })).status, 'quoted'); assert.equal((await set({ received: 300 })).status, 'confirmed');
  await set({ status: 'quoted', paid: 0, advance: 0 }); assert.equal((await set({ paid: 100 })).status, 'confirmed');
});

test('the money book follows payments, spending and sales, day by day', async () => {
  const { call, signIn } = shop(), me = await signIn(), now = today(), yesterday = today(Date.now() - 86_400_000);
  await call('/api/orders', order);
  const post = async (what: string, body: object) => call(`/api/owner/${what}`, body, me);
  await post('order', { id: 1, price: 1000, advance: 400, status: 'quoted' });
  await post('order', { id: 1, received: 400 });
  let all = (await post('order', { id: 1, received: 600 })).data;
  assert.deepEqual(all.money.map((m: any) => [m.kind, m.amount, m.day, m.order_id]), [['order', 600, now, 1], ['order', 400, now, 1]]);
  // A correction or money given back is the difference, so the book and the order always agree.
  all = (await post('order', { id: 1, paid: 900 })).data;
  assert.equal(all.money[0].amount, -100); assert.equal(totals(all.money).came, 900);
  all = (await post('order', { id: 1, private_note: 'x' })).data; assert.equal(all.money.length, 3);
  await post('money', { kind: 'sale', amount: 250, about: 'Pastries', day: now });
  all = (await post('money', { kind: 'spend', amount: 300, about: 'fuel', day: yesterday, note: '=1+1' })).data;
  assert.deepEqual(byDay(all.money).map((d) => [d.day, d.came, d.spent, d.left]), [[now, 1150, 0, 1150], [yesterday, 0, 300, -300]]);
  assert.equal(all.months.reduce((n: number, m: any) => n + m.came - m.spent, 0), 850);
  for (const bad of [{ kind: 'spend', amount: 5, about: 'nonsense', day: now }, { kind: 'spend', amount: 0, about: 'fuel', day: now }, { kind: 'spend', amount: 5, about: 'fuel', day: today(Date.now() + 2 * 86_400_000) }, { kind: 'sale', amount: -5, day: now }, { kind: 'sale', amount: 5, day: '2026-02-31' }]) assert.equal((await post('money', bad)).status, 400);
  // An order's payment can move to the right day, but not change its amount here.
  const first = all.money.find((m: any) => m.amount === 400); all = (await post('money', { id: first.id, day: yesterday, amount: 9 })).data;
  assert.deepEqual(all.money.find((m: any) => m.id === first.id), { ...first, day: yesterday });
  const sheet = await call('/api/owner/money-sheet', undefined, me); assert.match(sheet.raw, /,,300,"Gas and electricity","'=1\+1"/); assert.match(sheet.raw, /"Order DD-1001","Asha"/);
  assert.equal((await call('/api/owner/money-sheet')).status, 401); assert.equal((await call('/api/owner/money', { kind: 'sale', amount: 5, day: now })).status, 401);
  all = (await post('order-delete', { id: 1 })).data; assert.deepEqual(totals(all.money), { came: 250, spent: 300, left: -50 });
});

test('buying fills the stock, and a wrong entry takes it back out', async () => {
  const { call, signIn } = shop(), me = await signIn(), post = async (what: string, body: object) => call(`/api/owner/${what}`, body, me), now = today();
  let all = (await post('stock', { name: 'Maida', unit: 'kg', qty: 0.5, low: 2 })).data; const id = all.stock[0].id;
  assert.equal((await post('stock', { name: 'maida', unit: 'kg', qty: 1, low: 0 })).status, 409);
  for (const bad of [{ name: '', unit: 'kg', qty: 1, low: 0 }, { name: 'X', unit: 'box', qty: 1, low: 0 }, { name: 'X', unit: 'kg', qty: -1, low: 0 }, { name: 'X', unit: 'kg', qty: 'lots', low: 0 }]) assert.equal((await post('stock', bad)).status, 400);
  const buy = { kind: 'spend', amount: 240, about: 'ingredients', day: now, stock: id };
  assert.equal((await post('money', { ...buy, qty: 0 })).status, 400); assert.equal((await post('money', { ...buy, stock: 99, qty: 1 })).status, 404);
  all = (await post('money', { ...buy, qty: 5.25 })).data; assert.equal(all.stock[0].qty, 5.75); assert.deepEqual(spentOn(all.money), [['ingredients', 240]]);
  all = (await post('money-delete', { id: all.money[0].id })).data; assert.equal(all.stock[0].qty, 0.5); assert.equal(all.money.length, 0);
  await post('money', { ...buy, qty: 1 }); all = (await post('stock-delete', { id })).data; assert.equal(all.stock.length, 0); assert.equal(all.money[0].amount, 240);
  assert.equal(tidy(0.1 + 0.2), 0.3);
  const saved = (await call('/api/owner/backup', undefined, me)).data; assert.equal(saved.money.length, 1); assert.deepEqual(saved.stock, []);
});

test('payments from before the money book land on the right days', () => {
  const db = new DatabaseSync(':memory:'), folder = new URL('../migrations/', import.meta.url), run = (f: string) => db.exec(readFileSync(new URL(f, folder), 'utf8'));
  const files = readdirSync(folder).sort(); files.filter((f) => f < '0004').forEach(run);
  db.exec(`INSERT INTO customers (id, phone, name, created) VALUES (1, '1', 'A', '');
    INSERT INTO orders (id, token, customer, name, due, details, paid, created, updated) VALUES (1, 'a', 1, 'A', '2027-01-05', '{}', 2000, '', '2027-01-05T09:00:00.000Z'), (2, 'b', 1, 'A', '2027-01-02', '{}', 700, '', '2027-01-09T09:00:00.000Z'), (3, 'c', 1, 'A', '2027-01-02', '{}', 0, '', '2027-01-09T09:00:00.000Z');
    INSERT INTO events (order_id, at, what) VALUES (1, '2026-12-31T20:00:00.000Z', 'paid ₹1,000'), (1, '2027-01-05T09:00:00.000Z', 'paid ₹1,000'), (2, '2027-01-01T09:00:00.000Z', 'paid ₹500'), (2, '2027-01-01T09:00:00.000Z', 'paid total ₹700');`);
  run('0004_money_stock.sql');
  assert.deepEqual(db.prepare('SELECT order_id, day, amount FROM money ORDER BY id').all().map((r) => Object.values(r)), [[1, '2027-01-01', 1000], [1, '2027-01-05', 1000], [2, '2027-01-02', 700]]);
});

test('a monthly cost is written once a month, on its day, even after missed mornings', async () => {
  const { env, call, signIn } = shop(), me = await signIn(), post = async (what: string, body: object) => call(`/api/owner/${what}`, body, me), now = today(), month = now.slice(0, 7), rent = { name: 'Rent', about: 'other', amount: 3000, day: 1 };
  for (const bad of [{ ...rent, name: '' }, { ...rent, amount: 0 }, { ...rent, day: 32 }, { ...rent, day: 1.5 }, { ...rent, about: 'x' }]) assert.equal((await post('repeat', bad)).status, 400);
  assert.equal((await post('repeat', rent)).data.money.length, 0, 'not this month unless asked');
  let all = (await post('repeat', { ...rent, name: 'Internet', amount: 500, thisMonth: true })).data;
  assert.deepEqual(all.money.map((m: any) => [m.day, m.kind, m.amount, m.about, m.note]), [[`${month}-01`, 'spend', 500, 'other', 'Internet']]);
  // Taking the line out does not bring it back, and neither does another morning.
  await post('money-delete', { id: all.money[0].id }); await service.scheduled(null, env); await service.scheduled(null, env);
  assert.equal((await call('/api/owner/all', undefined, me)).data.money.length, 0);
  // Two months were missed, one of them short.
  const back = (n: number) => { const d = new Date(`${month}-01T00:00Z`); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 7); };
  await env.DB.prepare("UPDATE repeats SET last = ?, day = 31 WHERE name = 'Rent'").bind(back(3)).run(); await service.scheduled(null, env); await service.scheduled(null, env);
  all = (await call('/api/owner/all', undefined, me)).data; const end = (m: string) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).toISOString().slice(0, 10);
  assert.deepEqual(all.money.map((m: any) => m.day).filter((d: string) => d < `${month}-01`), [end(back(1)), end(back(2))]);
  all = (await post('repeat-delete', { id: all.repeats[0].id })).data; assert.equal(all.repeats.length, 1); assert.ok(all.money.length >= 2);
  assert.equal((await call('/api/owner/backup', undefined, me)).data.repeats.length, 1);
});

test('the shopping list adds up what the coming cakes need', async () => {
  const cart = { details: { what: '• Rasmalai — 2 Pounds × 2 = ₹2,600\n• Bento चॉकलेट ट्रफ़ल — ½ Pound × 1 = ₹450' } }, custom = { details: { flavour: 'Chocolate truffle', size: '1 kg' } }, phone = { details: { what: 'mango cake 3 pound' } }, vague = { details: { what: 'a nice cake' } };
  assert.deepEqual(cakesIn(cart), [{ flavour: 'Rasmalai', pounds: 2, count: 2 }, { flavour: 'Chocolate truffle', pounds: 0.6, count: 1 }]);
  assert.deepEqual(cakesIn(custom), [{ flavour: 'Chocolate truffle', pounds: 2.2, count: 1 }]); assert.deepEqual(cakesIn(phone), [{ flavour: 'Mango', pounds: 3, count: 1 }]); assert.equal(cakesIn(vague), null);
  const thing = (name: string, unit: string, qty: number, uses: number, flavours: string[] = [], low = 0) => ({ id: 1, name, unit, qty, low, uses, flavours });
  const list = toBuy([thing('Maida', 'kg', 1, 0.2), thing('Chocolate', 'kg', 0.1, 0.15, ['Chocolate truffle']), thing('Boxes', 'pieces', 2, 1), thing('Sugar', 'kg', 9, 0.1), thing('Candles', 'packets', 1, 0, [], 2)], [cart, custom, phone, vague]);
  assert.deepEqual(list.map((x) => [x.s.name, x.need, x.short]), [['Maida', 1.96, 0.96], ['Chocolate', 0.42, 0.32], ['Boxes', 5, 3], ['Candles', 0, 0]]);
  const { call, signIn } = shop(), me = await signIn(), saved = (await call('/api/owner/stock', { name: 'Maida', unit: 'kg', qty: 1, low: 0, uses: 0.2, flavours: ['Mango'] }, me)).data.stock[0];
  assert.equal(saved.uses, 0.2); assert.deepEqual(saved.flavours, ['Mango']);
});

test('refunds and deleted payments keep the order and the money book in step', async () => {
  const { call, signIn } = shop(), me = await signIn(), post = async (what: string, body: object) => call(`/api/owner/${what}`, body, me), now = today();
  await call('/api/orders', order); await post('order', { id: 1, price: 1000, advance: 400, received: 1000, status: 'done' });
  const check = (all: any, price: number, paid: number) => { const o = all.orders[0]; assert.deepEqual([o.price, o.paid, totals(all.money.filter((m: any) => m.order_id === 1)).came], [price, paid, paid]); };
  assert.equal((await post('refund', { order: 1, amount: 1001, day: now })).status, 400); assert.equal((await post('refund', { order: 1, amount: 0, day: now })).status, 400); assert.equal((await post('refund', { order: 9, amount: 1, day: now })).status, 404);
  let all = (await post('refund', { order: 1, amount: 300, day: now })).data; check(all, 700, 700);
  // A refund entered by mistake: the money is hers again. A payment that never came: the order is owed again.
  all = (await post('refund', { order: 1, amount: 700, day: now })).data; check(all, 0, 0); assert.equal(all.orders[0].advance, 0);
  await post('order-delete', { id: 1 }); await call('/api/orders', order); await post('order', { id: 2, price: 1000, advance: 0, received: 600, status: 'confirmed' });
  all = (await post('order', { id: 2, received: 400 })).data; const at = (all2: any) => [all2.orders[0].price, all2.orders[0].paid, totals(all2.money).came];
  all = (await post('money-delete', { id: all.money.find((m: any) => m.amount === 400).id })).data; assert.deepEqual(at(all), [1000, 600, 600]);
  // Refunding part of it leaves the same 400 still to pay; a cancelled order keeps its price.
  all = (await post('refund', { order: 2, amount: 100, day: now })).data; assert.deepEqual(at(all), [900, 500, 500]);
  all = (await post('money-delete', { id: all.money.find((m: any) => m.amount === -100).id })).data; assert.deepEqual(at(all), [1000, 600, 600], 'undoing a refund puts the price back too');
  await post('refund', { order: 2, amount: 100, day: now });
  await post('order', { id: 2, status: 'cancelled' }); all = (await post('refund', { order: 2, amount: 500, day: now })).data; assert.deepEqual(at(all), [900, 0, 0]);
  const gone = all.money.find((m: any) => m.amount === -500); all = (await post('money-delete', { id: gone.id })).data; assert.deepEqual(at(all), [900, 500, 500]);
  all = (await post('money', { kind: 'sale', amount: 200, about: 'Brownies', day: now })).data; const sale = all.money.find((m: any) => m.kind === 'sale');
  assert.equal((await post('refund', { sale: sale.id, amount: 201, day: now })).status, 400); all = (await post('refund', { sale: sale.id, amount: 50, day: now })).data; assert.equal(totals(all.money).came, 650);
  assert.equal((await call('/api/owner/refund', { order: 2, amount: 1, day: now })).status, 401);
});

test('the owner rewrites what a cake is made of', async () => {
  const { call, signIn } = shop(), me = await signIn(), set = (cakeAbout: object) => call('/api/owner/settings', { cakeAbout }, me), good = { line: 'Mango and cream', about: 'Fresh mango in cream.', lineHi: '', aboutHi: '' };
  assert.equal((await set({ Stone: good })).status, 400); assert.equal((await set({ Mango: { ...good, line: ' ' } })).status, 400); assert.equal((await set({ Mango: { ...good, about: 'x'.repeat(401) } })).status, 400); assert.equal((await set({ Mango: { line: 'a', about: 'b' } })).status, 400);
  assert.equal((await set({ Mango: good })).status, 200); assert.deepEqual((await call('/api/site')).data.cakeAbout, { Mango: good });
});

test('the owner sets cake prices and switches a flavour off, and a cart is checked against both', async () => {
  const { call, signIn } = shop(), me = await signIn(), set = (body: object) => call('/api/owner/settings', body, me);
  const cart = (what: string, lang = 'en') => call('/api/orders', { ...order, lang, details: { what, name: 'Aarav', handover: 'Pickup', time: '17:00', total: '1' } });
  const mango = '• Mango — 2 Pounds × 1 = ₹900';
  assert.equal((await cart(mango)).status, 201);
  assert.equal((await set({ cakePrices: { Mango: [500, 1000] } })).status, 400); assert.equal((await set({ cakePrices: { Stone: [500, 1000, 1500] } })).status, 400); assert.equal((await set({ cakesOff: ['Stone'] })).status, 400);
  assert.equal((await set({ cakePrices: { 'Chocolate fudge cupcakes': [360, 1, 2] } })).status, 400); assert.equal((await set({ cakePrices: { 'Chocolate fudge cupcakes': [360] } })).status, 200);
  assert.equal((await set({ cakePrices: { Mango: [500, 1000, 1400] } })).status, 200);
  assert.deepEqual((await call('/api/site')).data.cakePrices, { Mango: [500, 1000, 1400] });
  assert.equal((await set({ cakePrices: { Mango: [500, 1000, 1400, 20] } })).status, 400); assert.equal((await set({ cakePrices: { Mango: [500, 1000, 1400, 280] } })).status, 200);
  assert.equal((await cart('• Bento Mango — 250-300 g × 1 = ₹300')).status, 409); assert.equal((await cart('• Bento Mango — 250-300 g × 1 = ₹280')).status, 201);
  await set({ cakePrices: { Mango: [500, 1000, 1400] } });
  const old = await cart(mango); assert.equal(old.status, 409); assert.match(old.data.error, /prices have just changed/);
  assert.equal((await cart('• Mango — 2 Pounds × 1 = ₹1,000\n• Bento Mango — 250-300 g × 1 = ₹300')).status, 201);
  const { orders } = (await call('/api/owner/all', undefined, me)).data;
  assert.deepEqual(orders.map((o: { details: { total: string } }) => o.details.total), ['900', '280', '1300'], 'each order keeps the total it was placed at');
  await set({ cakesOff: ['Mango'] });
  assert.match((await cart('• Bento Mango — 250-300 g × 1 = ₹300')).data.error, /Mango is not available/); assert.match((await cart('• बेंटो मैंगो — ½ पाउंड × 1 = ₹300', 'hi')).data.error, /मैंगो अभी उपलब्ध नहीं/);
  assert.equal((await cart('• Vanilla — 1 Pound × 1 = ₹400')).status, 201);
});

test('delivery is charged by distance, and the address stays with the bakery', async () => {
  assert.deepEqual([0.3, 2, 2.1, 3, 3.1, 7].map(deliveryFee), [30, 30, 50, 50, 70, 130]);
  assert.equal(tripTo('25.3853847,87.0998771')!.fee, 30); assert.equal(spotOf('<b>'), ''); assert.equal(spotOf('95,10'), ''); assert.equal(tripTo(''), null);
  const near = tripTo('25.41238,87.09988')!; assert.deepEqual(near, { km: 3.9, fee: 70 }); assert.equal(tripTo('28.61,77.20')!.fee, 0);
  // Up to 15 km there is a charge. Farther away the bakery decides.
  const edge = tripTo('25.48,87.09988')!, far = tripTo('25.50,87.09988')!; assert.ok(edge.km < 15 && edge.fee === deliveryFee(edge.km)); assert.ok(far.km > 15 && far.fee === 0);
  const { call, signIn } = shop(), me = await signIn(), what = '• Vanilla — 1 Pound × 1 = ₹400';
  const send = (details: object) => call('/api/orders', { ...order, details: { what, ...details } }), all = async () => (await call('/api/owner/all', undefined, me)).data.orders;
  // A charge sent by the phone is ignored.
  const sent = await send({ handover: 'Delivery', address: 'House 4, Station Road', spot: '25.41238,87.09988', fee: '1', km: '0' }); assert.equal(sent.status, 201);
  const kept = (await all())[0].details; assert.deepEqual([kept.address, kept.km, kept.fee, kept.total], ['House 4, Station Road', '3.9', '70', '470']);
  const seen = (await call('/api/order', undefined, { 'X-Order': sent.data.token })).data.details; assert.equal(seen.fee, '70'); assert.ok(!('address' in seen) && !('spot' in seen));
  await send({ handover: 'Delivery', address: 'House 4, Station Road' }); await send({ handover: 'Pickup', address: 'House 4', spot: '25.41238,87.09988' });
  for (const o of await all()) if (o.details.total !== '470') { assert.equal(o.details.total, '400'); assert.ok(!o.details.fee); if (o.details.handover === 'Pickup') assert.ok(!o.details.address); }
});

test('a closed bakery takes no orders for those days and says so', async () => {
  const { call, signIn } = shop(), me = await signIn(), put = (b: object) => call('/api/owner/settings', b, me), day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  assert.equal((await put({ closedDates: ['soon'] })).status, 400); assert.equal((await put({ closedDates: [day(5), day(6)] })).status, 200);
  assert.match((await call('/api/orders', { ...order, lang: 'en', due: day(5) })).data.error, /bakery is closed/); assert.equal((await call('/api/orders', { ...order, lang: 'en', due: day(7) })).status, 201);
  assert.deepEqual((await call('/api/site')).data.closedDates, [day(5), day(6)]);
  const shut = { closedDates: ['2026-12-30', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-20', '2027-01-31', '2027-02-01', '2027-06-01'] };
  assert.equal(closedNotice(shut, '2027-01-01', 'en'), 'The bakery is closed on 5 to 7 January, 20 January and 31 January to 1 February. Please choose another date.'); assert.match(closedNotice(shut, '2027-01-01', 'hi'), /5 से 7 जनवरी/); assert.equal(closedNotice({}, '2027-01-01', 'en'), '');
});

test('a box of cupcakes has its own price and its own switch', async () => {
  const { call, signIn } = shop(), me = await signIn(), set = (b: object) => call('/api/owner/settings', b, me), cart = (what: string) => call('/api/orders', { ...order, lang: 'en', details: { what, name: '', handover: 'Pickup', time: '', total: '1' } });
  const box = '• Chocolate fudge cupcakes — Box of 6 × 1 = ₹'; assert.equal((await cart(`${box}350`)).status, 201);
  await set({ cakePrices: { 'Chocolate fudge cupcakes': [360] } }); assert.equal((await cart(`${box}350`)).status, 409); assert.equal((await cart(`${box}360`)).status, 201);
  await set({ cakesOff: ['Chocolate fudge cupcakes'] }); assert.match((await cart(`${box}360`)).data.error, /cupcakes are not available/); assert.equal((await cart('• Chocolate fudge — 1 Pound × 1 = ₹650')).status, 201, 'the cake stays on');
});

test('a coupon takes money off only when it should, and the service does the sums', async () => {
  const { call, signIn } = shop(), me = await signIn(), base = { code: 'SWEET10', kind: 'percent', value: 10, min: 500, until: '', once: true, on: true };
  const set = (c: object) => call('/api/owner/settings', { coupons: [c] }, me), what = '• Mango — 2 Pounds × 1 = ₹900', buy = (coupon: string, phone = order.phone, lines = what) => call('/api/orders', { ...order, phone, details: { what: lines, coupon, off: '800', total: '1' } });
  assert.equal((await call('/api/site')).data.coupons, false);
  for (const bad of [{ value: 91 }, { value: 0 }, { code: 'a b' }, { code: 'AB' }, { until: 'soon' }, { min: -1 }]) assert.equal((await set({ ...base, ...bad })).status, 400, JSON.stringify(bad));
  assert.equal((await call('/api/owner/settings', { coupons: [base, base] }, me)).status, 400);
  assert.equal((await set(base)).status, 200);
  const site = await call('/api/site'); assert.equal(site.data.coupons, true); assert.ok(!site.raw.includes('SWEET10'), 'codes are never handed out');
  assert.deepEqual((await call('/api/coupon', { code: 'sweet 10', what })).data, { code: 'SWEET10', kind: 'percent', value: 10, min: 500 });
  assert.equal((await call('/api/coupon', { code: 'NOPE', what })).status, 409);
  assert.match((await buy('SWEET10', order.phone, '• Mango — 1 Pound × 1 = ₹450')).data.error, /₹500 or more/);
  assert.equal((await buy('SWEET10')).status, 201);
  const [o] = (await call('/api/owner/all', undefined, me)).data.orders;
  assert.equal(o.details.total, '810'); assert.equal(o.details.off, '90'); assert.equal(o.details.coupon, 'SWEET10');
  assert.match((await buy('SWEET10')).data.error, /already used/); assert.equal((await buy('SWEET10', '98765 43211')).status, 201);
  await set({ ...base, until: '2020-01-01' }); assert.equal((await buy('SWEET10', '98765 43212')).status, 409); assert.equal((await call('/api/site')).data.coupons, false);
  await set({ ...base, kind: 'rupees', value: 5000, min: 0, once: false }); assert.equal((await buy('SWEET10')).status, 201);
  assert.equal((await call('/api/owner/all', undefined, me)).data.orders.find((x: { details: { off: string } }) => x.details.off === '810').details.total, '90', 'never more than 90% off');
});
