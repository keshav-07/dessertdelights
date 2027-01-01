/** Order steps, money and ready-written messages. Shared by the service, the owner's page and the customer's page. */
import type { Lang } from './i18n.ts';
export const steps = ['new', 'quoted', 'confirmed', 'baking', 'ready', 'done'] as const;
export type Status = (typeof steps)[number] | 'cancelled';
export const isStatus = (s: unknown): s is Status => s === 'cancelled' || (steps as readonly unknown[]).includes(s);
export const stepNames: Record<Status, [string, string]> = {
  new: ['Order received', 'ऑर्डर मिल गया'], quoted: ['Price sent', 'क़ीमत भेजी गई'], confirmed: ['Confirmed', 'पक्का हुआ'],
  baking: ['Being made', 'बन रहा है'], ready: ['Ready', 'तैयार है'], done: ['Handed over', 'सौंप दिया'], cancelled: ['Cancelled', 'रद्द'],
};
export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
export const orderNo = (id: number) => `DD-${1000 + id}`;
/** '98765 43210', '+91 98765-43210' and '098765...' all become '919876543210'. '' when it is not an Indian mobile number. */
export function cleanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^(?:0{0,2}91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits) ? `91${digits}` : '';
}
type Owed = { status: Status; price: number | null; advance: number; paid: number };
/** The part of the advance still missing. Only an order waiting to be booked can need one: once the owner confirms, nobody is asked for it again. */
export const advanceDue = (o: Owed) => (o.status === 'quoted' && o.price ? Math.max(0, Math.min(o.advance, o.price) - o.paid) : 0);
/** What to pay next: the missing advance, or everything that is left. */
export const dueNow = (o: Owed) => advanceDue(o) || Math.max(0, (o.price ?? 0) - o.paid);
/** The words sent with the price belong to the price. They are not repeated once money has come or the order has moved on. */
export const priceNote = (o: Owed & { note: string }) => (o.status === 'quoted' && !o.paid ? o.note : '');
export const upiLink = (o: { upi: string; payee: string; amount: number; no: string }) =>
  `upi://pay?pa=${encodeURIComponent(o.upi)}&pn=${encodeURIComponent(o.payee)}&am=${o.amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(o.no)}`;

/** Days without orders: full days, dates the bakery is closed, and weekly days off (0 is Sunday) unless she opened that one date. */
export interface Days { fullDates?: string[]; closedDates?: string[]; daysOff?: number[]; openDates?: string[] }
export const weekday = (iso: string) => new Date(`${iso}T00:00Z`).getUTCDay();
export const isDayOff = (iso: string, d: Days) => Boolean(d.closedDates?.includes(iso) || d.daysOff?.includes(weekday(iso)) && !d.openDates?.includes(iso));
export const dayName = (n: number, lang: Lang) => new Date(Date.UTC(2026, 1, 1 + n)).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', timeZone: 'UTC' });
export const closedOn = (days: number[], lang: Lang) => new Intl.ListFormat(lang === 'hi' ? 'hi-IN' : 'en-IN').format([...days].sort((a, b) => a - b).map((n) => dayName(n, lang)));
/** Dates in a row as one stretch: [['2027-01-05', '2027-01-07'], ['2027-01-20', '2027-01-20']]. */
export function stretches(dates: string[]): [string, string][] {
  const out: [string, string][] = [];
  for (const d of [...new Set(dates)].sort()) { const last = out.at(-1); if (last && Date.parse(d) - Date.parse(last[1]) === 86_400_000) last[1] = d; else out.push([d, d]); }
  return out;
}
/** "5 January and 20 to 23 January", in the reader's language. */
export function datesInWords(dates: string[], lang: Lang): string {
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN', day = (iso: string, month = true) => new Date(`${iso}T00:00Z`).toLocaleDateString(locale, { day: 'numeric', ...(month && { month: 'long' }), timeZone: 'UTC' });
  return new Intl.ListFormat(locale).format(stretches(dates).map(([a, b]) => (a === b ? day(a) : `${day(a, a.slice(0, 7) !== b.slice(0, 7))} ${lang === 'hi' ? 'से' : 'to'} ${day(b)}`)));
}
/** What the website says about the closed dates still to come in the next two months. Empty when there are none. */
export function closedNotice(d: Days, now: string, lang: Lang): string {
  const until = new Date(Date.parse(now) + 60 * 86_400_000).toISOString().slice(0, 10), ahead = (d.closedDates ?? []).filter((x) => x >= now && x <= until), words = ahead.length ? datesInWords(ahead, lang) : '';
  return words && (lang === 'hi' ? `बेकरी ${words} को बंद रहेगी। कृपया कोई और तारीख़ चुनें।` : `The bakery is closed on ${words}. Please choose another date.`);
}
/** What a customer asked to change. `answer` appears once the owner has replied. */
export interface Wish { due: string; time: string; note: string; answer?: 'yes' | 'no' }
/** Orders that can still be moved by the customer. After this the baking has started. */
export const canMove = (s: Status) => s === 'new' || s === 'quoted' || s === 'confirmed';
/** Pictures the bakery sends back, up to 3. `liked` is the one the customer chose. */
export interface Offer { pics: string[]; words: string; liked: string }
/** Kilos from words like '2 kg', '1.5 किलो' or '30 people'. 0 when it cannot tell. */
export function kilosIn(size: string | undefined, perKg = 10): number {
  const kg = size?.match(/(\d+(?:\.\d+)?)\s*(?:kgs?|kilos?|किलो|किग्रा)/i), grams = size?.match(/(\d{3,4})\s*(?:gm?s?|grams?|ग्राम)(?![a-z])/i), people = size?.match(/(\d+)\s*(?:people|persons?|guests?|लोग)/i);
  return kg ? Number(kg[1]) : grams ? Number(grams[1]) / 1000 : people ? Math.max(0.5, Math.ceil(Number(people[1]) / perKg * 2) / 2) : 0;
}
type Priced = { id: number; price: number | null; status: Status; due: string; details: Record<string, string> };
/** Past orders most like this one, best match first. Only orders the customer agreed to count. */
export function similar<O extends Priced>(o: O, all: O[], perKg = 10): O[] {
  const kg = kilosIn(o.details.size, perKg), same = (x: O, key: string) => Boolean(o.details[key]) && o.details[key] === x.details[key];
  const score = (x: O) => { const k = kilosIn(x.details.size, perKg); return (kg && k ? Math.max(0, 4 - Math.abs(kg - k) * 2) : 0) + (same(x, 'flavour') ? 2 : 0) + (same(x, 'tiers') ? 1 : 0) + (same(x, 'shape') ? 1 : 0) + (same(x, 'occasion') ? 1 : 0); };
  return all.filter((x) => x.id !== o.id && x.price && ['confirmed', 'baking', 'ready', 'done'].includes(x.status)).map((x) => ({ x, n: score(x) })).filter((y) => y.n >= 2).sort((a, b) => b.n - a.n || b.x.due.localeCompare(a.x.due)).slice(0, 3).map((y) => y.x);
}

/** '17:30' becomes '5:30 pm'. */
export const clock = (time: string | undefined, lang: Lang) => (time && /^\d\d:\d\d$/.test(time) ? new Date(`2026-01-01T${time}`).toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit' }) : '');
