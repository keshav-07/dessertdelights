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

/** Days she is closed: single full days, and weekly days off (0 is Sunday) unless she opened that one date. */
export interface Days { fullDates?: string[]; daysOff?: number[]; openDates?: string[] }
export const weekday = (iso: string) => new Date(`${iso}T00:00Z`).getUTCDay();
export const isDayOff = (iso: string, d: Days) => Boolean(d.daysOff?.includes(weekday(iso)) && !d.openDates?.includes(iso));
export const dayName = (n: number, lang: Lang) => new Date(Date.UTC(2026, 1, 1 + n)).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', timeZone: 'UTC' });
export const closedOn = (days: number[], lang: Lang) => new Intl.ListFormat(lang === 'hi' ? 'hi-IN' : 'en-IN').format([...days].sort((a, b) => a - b).map((n) => dayName(n, lang)));
/** What a customer asked to change. `answer` appears once the owner has replied. */
export interface Wish { due: string; time: string; note: string; answer?: 'yes' | 'no' }
/** Orders that can still be moved by the customer. After this the baking has started. */
export const canMove = (s: Status) => s === 'new' || s === 'quoted' || s === 'confirmed';
export function wishMessage(o: { id: number; name: string }, yes: boolean, link: string, lang: Lang, date: string): string {
  const hi = lang === 'hi', no = orderNo(o.id);
  return [`${hi ? 'नमस्ते' : 'Hello'} ${o.name},`, '', yes ? (hi ? `हो गया। आपका ऑर्डर ${no} अब ${date} के लिए है।` : `Done. Your order ${no} is now for ${date}.`) : (hi ? `माफ़ कीजिए, हम ऑर्डर ${no} में यह बदलाव नहीं कर पाएँगे। ऑर्डर ${date} के लिए ही है।` : `Sorry, we cannot make that change to order ${no}. It is still for ${date}.`), '', link, '', 'Dessert Delights'].join('\n');
}
/** Pictures the bakery sends back, up to 3. `liked` is the one the customer chose. */
export interface Offer { pics: string[]; words: string; liked: string }
export function offerMessage(o: { id: number; name: string }, link: string, lang: Lang): string {
  const hi = lang === 'hi', no = orderNo(o.id);
  return [`${hi ? 'नमस्ते' : 'Hello'} ${o.name},`, '', hi ? `हमने आपके ऑर्डर ${no} के लिए एक फ़ोटो भेजी है। देखकर बताइए, कैसी लगी:` : `We have sent a picture for your order ${no}. Have a look and tell us if you like it:`, '', link, '', 'Dessert Delights'].join('\n');
}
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

export interface Told { id: number; name: string; status: Status; price: number | null; advance: number; paid: number; note: string; cake?: string }
/** The WhatsApp message for the step an order has just reached. `fresh` is a note the owner wrote just now. */
export function stepMessage(o: Told, link: string, lang: Lang, date: string, fresh = ''): string {
  const hi = lang === 'hi', no = orderNo(o.id), rest = o.price ? Math.max(0, o.price - o.paid) : 0, now = advanceDue(o), words = fresh || priceNote(o);
  const got: [string, string] = o.paid ? [` We have received ${rupees(o.paid)}, thank you.`, ` ${rupees(o.paid)} मिल गए हैं, धन्यवाद।`] : ['', ''];
  const say: Record<Status, [string, string]> = {
    new: [`We have your order ${no} for ${date}. We will send the price soon.`, `आपका ऑर्डर ${no} (${date}) मिल गया है। हम जल्द क़ीमत भेजेंगे।`],
    quoted: [`The price for your order ${no} (${date}) is ${rupees(o.price ?? 0)}.${got[0]}${now ? o.paid || now === o.price ? ` Please pay ${rupees(now)}${o.paid ? ' more' : ''} to book it.` : ` Please pay ${rupees(now)} in advance to book it.` : ''} Open this link to confirm:`, `आपके ऑर्डर ${no} (${date}) की क़ीमत ${rupees(o.price ?? 0)} है।${got[1]}${now ? o.paid || now === o.price ? ` बुकिंग के लिए ${rupees(now)}${o.paid ? ' और' : ''} दें।` : ` बुकिंग के लिए ${rupees(now)} एडवांस दें।` : ''} पक्का करने के लिए यह लिंक खोलें:`],
    confirmed: [`Your order ${no} is confirmed for ${date}.${got[0]}`, `आपका ऑर्डर ${no} ${date} के लिए पक्का हो गया है।${got[1]}`],
    baking: [`We are making your order ${no} now.`, `आपका ऑर्डर ${no} अब बन रहा है।`],
    ready: [`Your order ${no} is ready.${o.cake ? ' See its photo in the link.' : ''}${rest ? ` ${rupees(rest)} is left to pay.` : ''}`, `आपका ऑर्डर ${no} तैयार है।${o.cake ? ' फ़ोटो लिंक में देखें।' : ''}${rest ? ` ${rupees(rest)} देना बाक़ी है।` : ''}`],
    done: [`Thank you for ordering from us. We would love to hear how it was:`, `हमसे ऑर्डर करने के लिए धन्यवाद। कैसा लगा, ज़रूर बताइए:`],
    cancelled: [`Your order ${no} for ${date} has been cancelled.`, `आपका ऑर्डर ${no} (${date}) रद्द कर दिया गया है।`],
  };
  return [`${hi ? 'नमस्ते' : 'Hello'} ${o.name},`, '', say[o.status][hi ? 1 : 0], ...(words ? ['', words] : []), '', link, '', 'Dessert Delights'].join('\n');
}
/** '17:30' becomes '5:30 pm'. */
export const clock = (time: string | undefined, lang: Lang) => (time && /^\d\d:\d\d$/.test(time) ? new Date(`2026-01-01T${time}`).toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit' }) : '');
