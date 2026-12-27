import type { Lang } from './i18n.ts';

export interface CakeOrder {
  occasion: string; date: string; shape: string; tiers: string; colour: string;
  /** Empty when the customer wants help choosing. */
  flavour?: string;
  name: string; size: string; idea: string; photo: string; handover: string;
  /** Link that opens the designer showing this exact cake. */
  sketch?: string;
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

/** Returns what is wrong with a date, or '' when it is fine. */
export function dateProblem(iso: string, today: string, fullDates: readonly string[], lang: Lang = 'en', notice = 0, dayOff = false): string {
  const hi = lang === 'hi';
  if (!iso) return hi ? 'वह तारीख़ चुनें जब केक चाहिए।' : 'Choose the date you need it.';
  if (iso < today) return hi ? 'यह तारीख़ बीत चुकी है। आगे की तारीख़ चुनें।' : 'That date has passed. Choose a later one.';
  const earliest = addDays(today, notice);
  if (iso < earliest) return hi
    ? `कस्टम केक के लिए यह तारीख़ बहुत जल्दी है। सबसे पहली तारीख़: ${niceDate(earliest, lang)}।`
    : `That is too soon for a custom cake. The earliest date is ${niceDate(earliest)}.`;
  if (dayOff) return hi ? 'उस दिन हम बंद रहते हैं। दूसरी तारीख़ चुनें।' : 'We are closed that day. Choose another date.';
  if (fullDates.includes(iso)) return hi ? 'उस दिन की सारी बुकिंग हो चुकी है। दूसरी तारीख़ चुनें या हमें कॉल करें।' : 'We are fully booked that day. Choose another date, or call us.';
  return '';
}

/** Answers arrive already worded in the page's language. */
export function cakeMessage(o: CakeOrder, lang: Lang = 'en'): string {
  const hi = lang === 'hi';
  const help = hi ? 'चुनने में मदद करें' : 'Help me choose';
  const lines: [string, string, string][] = [
    ['Occasion', 'अवसर', o.occasion],
    ['Date', 'तारीख़', niceDate(o.date, lang)],
    ['Shape', 'आकार', `${o.shape}${o.tiers ? `, ${o.tiers}` : ''}`],
    ['Colour', 'रंग', o.colour],
    ['Flavour', 'फ़्लेवर', o.flavour || help],
    ['Name or message', 'नाम या संदेश', o.name.trim() || (hi ? 'कुछ नहीं' : 'None')],
    ['Size', 'साइज़', o.size.trim() || help],
    ['Idea', 'आइडिया', o.idea.trim()],
    ['Photo', 'फ़ोटो', o.photo],
    ['Pickup or delivery', 'पिकअप या डिलीवरी', o.handover],
  ];
  return [
    hi ? 'नमस्ते Dessert Delights, मुझे एक केक चाहिए।' : 'Hello Dessert Delights, I would like a cake.', '',
    ...lines.filter(([, , answer]) => answer).map(([en, inHindi, answer]) => `${hi ? inHindi : en}: ${answer}`), '',
    ...(o.sketch ? [`${hi ? 'केक का स्केच' : 'See the sketch'}: ${o.sketch}`, ''] : []),
    hi ? 'कृपया क़ीमत बताएँ और यह भी कि इस तारीख़ पर केक मिल सकता है या नहीं।' : 'Please confirm the price and whether this date is available.',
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
