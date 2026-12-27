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
/** What to pay now: the advance first, then the rest. */
export function dueNow(o: { price: number | null; advance: number; paid: number }): number {
  if (!o.price) return 0;
  return o.paid < o.advance ? Math.min(o.advance, o.price) - o.paid : Math.max(0, o.price - o.paid);
}
export const upiLink = (o: { upi: string; payee: string; amount: number; no: string }) =>
  `upi://pay?pa=${encodeURIComponent(o.upi)}&pn=${encodeURIComponent(o.payee)}&am=${o.amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(o.no)}`;

export interface Told { id: number; name: string; status: Status; price: number | null; advance: number; paid: number; note: string }
/** The WhatsApp message for the step an order has just reached. */
export function stepMessage(o: Told, link: string, lang: Lang, date: string): string {
  const hi = lang === 'hi', no = orderNo(o.id), rest = o.price ? Math.max(0, o.price - o.paid) : 0, now = dueNow(o);
  const say: Record<Status, [string, string]> = {
    new: [`We have your order ${no} for ${date}. We will send the price soon.`, `आपका ऑर्डर ${no} (${date}) मिल गया है। हम जल्द क़ीमत भेजेंगे।`],
    quoted: [`The price for your order ${no} (${date}) is ${rupees(o.price ?? 0)}.${now && now < (o.price ?? 0) ? ` Please pay ${rupees(now)} in advance to book it.` : ''} Open this link to confirm:`, `आपके ऑर्डर ${no} (${date}) की क़ीमत ${rupees(o.price ?? 0)} है।${now && now < (o.price ?? 0) ? ` बुकिंग के लिए ${rupees(now)} एडवांस दें।` : ''} पक्का करने के लिए यह लिंक खोलें:`],
    confirmed: [`Your order ${no} is confirmed for ${date}.`, `आपका ऑर्डर ${no} ${date} के लिए पक्का हो गया है।`],
    baking: [`We are making your order ${no} now.`, `आपका ऑर्डर ${no} अब बन रहा है।`],
    ready: [`Your order ${no} is ready.${rest ? ` ${rupees(rest)} is left to pay.` : ''}`, `आपका ऑर्डर ${no} तैयार है।${rest ? ` ${rupees(rest)} देना बाक़ी है।` : ''}`],
    done: [`Thank you for ordering from us. We would love to hear how it was:`, `हमसे ऑर्डर करने के लिए धन्यवाद। कैसा लगा, ज़रूर बताइए:`],
    cancelled: [`Your order ${no} for ${date} has been cancelled.`, `आपका ऑर्डर ${no} (${date}) रद्द कर दिया गया है।`],
  };
  return [`${hi ? 'नमस्ते' : 'Hello'} ${o.name},`, '', say[o.status][hi ? 1 : 0], ...(o.note ? ['', o.note] : []), '', link, '', 'Dessert Delights'].join('\n');
}
/** '17:30' becomes '5:30 pm'. */
export const clock = (time: string | undefined, lang: Lang) => (time && /^\d\d:\d\d$/.test(time) ? new Date(`2026-01-01T${time}`).toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit' }) : '');
