import { business } from '../config/business.ts';
import type { Lang } from './i18n.ts';

export interface CakeOrder {
  occasion: string; date: string; shape: string; tiers: string; colour: string;
  /** Empty when the customer wants help choosing. */
  flavour?: string;
  name: string; size: string; idea: string; photo: string; handover: string;
  /** Only for delivery. */
  address?: string; distance?: string; charge?: string;
  /** The customer. */
  who?: string;
  /** Needed sooner than the usual notice. */
  rush?: boolean;
}

/** Local calendar date as YYYY-MM-DD (never UTC, which is a day behind in the Indian morning). */
export const isoDate = (d: Date) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00`);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

/** '1 day' or '2 days', in either language. */
export const dayCount = (n: number, lang: Lang = 'en') => (lang === 'hi' ? `${n} दिन` : `${n} day${n === 1 ? '' : 's'}`);

export const niceDate = (iso: string, lang: Lang = 'en') =>
  new Date(`${iso}T00:00`).toLocaleDateString(`${lang}-IN`, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Needed sooner than the usual notice, counted from the day it was ordered. */
export const isRush = (due: string, ordered: string, kind: keyof typeof business.noticeDays) => Boolean(due) && due < addDays(ordered, business.noticeDays[kind]);
/** The first day that can be picked: today, or tomorrow once the shop has closed. */
export const firstDay = (now: Date) => addDays(isoDate(now), now.getHours() >= business.closesAt ? 1 : 0);
/** What a customer reads next to a rush date. */
export const rushNote = (due: string, today: string, lang: Lang) => {
  const now = due === today;
  return lang === 'hi' ? `${now ? 'आज ही केक चाहिए?' : 'केक जल्दी चाहिए?'} ऑर्डर भेज दें। बन पाएगा या नहीं, हम WhatsApp पर बताएँगे। हमारे हाँ कहने के बाद ही ऑर्डर पक्का होगा।` : `${now ? 'Need it today?' : 'Need it this soon?'} Send your order and we will tell you on WhatsApp if we can make it. It is booked only after we say yes.`;
};

/** Returns what is wrong with a date, or '' when it is fine. */
export function dateProblem(iso: string, today: string, fullDates: readonly string[], lang: Lang = 'en', dayOff = false, first = today): string {
  const hi = lang === 'hi';
  if (!iso) return hi ? 'वह तारीख़ चुनें जब केक चाहिए।' : 'Choose the date you need it.';
  if (iso < today) return hi ? 'यह तारीख़ बीत चुकी है। आगे की तारीख़ चुनें।' : 'That date has passed. Choose a later one.';
  if (iso < first) return hi ? 'आज के लिए दुकान बंद हो चुकी है। आगे की तारीख़ चुनें।' : 'We have closed for today. Choose a later date.';
  if (dayOff) return hi ? 'उस दिन बेकरी बंद है। दूसरी तारीख़ चुनें।' : 'The bakery is closed that day. Choose another date.';
  if (fullDates.includes(iso)) return hi ? 'उस दिन की सारी बुकिंग हो चुकी है। दूसरी तारीख़ चुनें या हमें कॉल करें।' : 'We are fully booked that day. Choose another date, or call us.';
  return '';
}

/** Answers arrive already worded in the page's language. What the customer left open is asked in one line, not listed answer by answer. */
export function cakeMessage(o: CakeOrder, lang: Lang = 'en'): string {
  const hi = lang === 'hi', help = hi ? 'चुनने में मदद करें' : 'Help me choose';
  const lines: [string, string, string][] = [
    ['Name', 'नाम', (o.who ?? '').trim()],
    ['Date', 'तारीख़', niceDate(o.date, lang)],
    ['Occasion', 'अवसर', o.occasion],
    ['Flavour', 'फ़्लेवर', o.flavour || help],
    ['Size', 'साइज़', o.size.trim() || help],
    ['Shape', 'आकार', `${o.shape}${o.tiers ? `, ${o.tiers}` : ''}`],
    ['Colour', 'रंग', o.colour],
    ['Write on the cake', 'केक पर लिखना है', o.name.trim()],
    ['Idea', 'आइडिया', o.idea.trim()],
    ['Photo', 'फ़ोटो', o.photo],
    ['Pickup or delivery', 'पिकअप या डिलीवरी', o.handover],
    ['Address', 'पता', o.address ?? ''],
    ['Distance', 'दूरी', o.distance ?? ''],
    ['Delivery charge', 'डिलीवरी चार्ज', o.charge ?? ''],
  ];
  const open = lines.filter(([, , answer]) => answer === help).map(([en, inHindi]) => (hi ? inHindi : en.toLowerCase()));
  return [
    hi ? 'नमस्ते Dessert Delights, मुझे एक कस्टम केक चाहिए।' : 'Hello Dessert Delights, I would like a custom cake.', '',
    ...lines.filter(([, , answer]) => answer && answer !== help).map(([en, inHindi, answer]) => `${hi ? inHindi : en}: ${answer}`), '',
    ...(open.length ? [`${hi ? 'इन्हें चुनने में मेरी मदद करें' : 'Please help me choose'}: ${open.join(', ')}`] : []),
    o.rush ? (hi ? 'मुझे केक जल्दी चाहिए। कृपया बताएँ कि बन पाएगा या नहीं, और क़ीमत भी।' : 'I need it at short notice. Please tell me if you can make it, and the price.') : hi ? 'कृपया क़ीमत बताएँ और यह भी कि इस तारीख़ पर केक मिल सकता है या नहीं।' : 'Please tell me the price, and if this date is available.',
  ].join('\n');
}

export const whatsappLink = (number: string, message: string) => `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

/** A calendar file that repeats every year, two weeks before the date. */
export function reminderFile(iso: string, title: string, url: string, stamp: Date): string {
  let years = 0;
  let start: Date;
  do {
    start = new Date(`${iso}T00:00`);
    start.setFullYear(start.getFullYear() + ++years);
    start.setDate(start.getDate() - 14);
  } while (start <= stamp);
  const clean = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const day = isoDate(start).replaceAll('-', '');
  const utc = stamp.toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dessert Delights//Reminder//EN', 'BEGIN:VEVENT', `UID:${utc}-${day}@dessertdelights`,
    `DTSTAMP:${utc}`, `DTSTART;VALUE=DATE:${day}`, 'RRULE:FREQ=YEARLY', `SUMMARY:${clean(title)}`, `DESCRIPTION:${clean(`Order again: ${url}`)}`,
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

/** Hands the reminder to the customer's calendar app. */
export function saveReminder(iso: string, title: string, url: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([reminderFile(iso, title, url, new Date())], { type: 'text/calendar' }));
  link.download = 'cake-reminder.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
