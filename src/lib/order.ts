export interface CakeOrder {
  occasion: string; date: string; shape: string; tiers: string; colour: string;
  name: string; size: string; idea: string; photo: string; handover: string;
}

/** Local calendar date as YYYY-MM-DD (never UTC, which is a day behind in the Indian morning). */
export const isoDate = (d: Date) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

export const niceDate = (iso: string) =>
  new Date(`${iso}T00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Returns what is wrong with a date, or '' when it is fine. */
export function dateProblem(iso: string, today: string, fullDates: readonly string[]): string {
  if (!iso) return 'Choose the date you need it.';
  if (iso < today) return 'That date has passed. Choose a later one.';
  if (fullDates.includes(iso)) return 'We are fully booked that day. Choose another date, or call us.';
  return '';
}

export function cakeMessage(o: CakeOrder): string {
  return [
    'Hello Dessert Delights, I would like a cake.', '',
    `Occasion: ${o.occasion}`,
    `Date: ${niceDate(o.date)}`,
    `Shape: ${o.shape}${o.tiers ? `, ${o.tiers}` : ''}`,
    `Colour: ${o.colour}`,
    `Name or message: ${o.name.trim() || 'None'}`,
    `Size: ${o.size.trim() || 'Help me choose'}`,
    `Idea: ${o.idea.trim() || 'Help me choose'}`,
    `Photo: ${o.photo}`,
    `Pickup or delivery: ${o.handover}`, '',
    'Please confirm the price and whether this date is available.',
  ].join('\n');
}

export const whatsappLink = (number: string, message: string) => `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

/** A calendar file that repeats every year, two weeks before the date. */
export function reminderFile(iso: string, title: string, url: string, stamp: Date): string {
  const start = new Date(`${iso}T00:00`);
  start.setFullYear(start.getFullYear() + 1);
  start.setDate(start.getDate() - 14);
  const clean = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const day = isoDate(start).replaceAll('-', '');
  const utc = stamp.toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dessert Delights//Reminder//EN', 'BEGIN:VEVENT', `UID:${utc}-${day}@dessertdelights`,
    `DTSTAMP:${utc}`, `DTSTART;VALUE=DATE:${day}`, 'RRULE:FREQ=YEARLY', `SUMMARY:${clean(title)}`, `DESCRIPTION:${clean(`Order again: ${url}`)}`,
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
