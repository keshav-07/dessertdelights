/** The bakery's money book and kitchen stock. No page code here, so the sums can be tested. */
export type MoneyKind = 'order' | 'sale' | 'spend';
export interface Entry { id: number; day: string; kind: MoneyKind; amount: number; about: string; note: string; order_id: number | null; stock_id: number | null; qty: number | null }
export interface MonthSum { month: string; came: number; spent: number }
export interface Stock { id: number; name: string; unit: string; qty: number; low: number }

/** What money is spent on: saved word, English, Hindi. */
export const spendKinds: [string, string, string][] = [['ingredients', 'Ingredients', 'सामान'], ['packing', 'Boxes and packing', 'डिब्बे और पैकिंग'], ['fuel', 'Gas and electricity', 'गैस और बिजली'], ['rent', 'Rent', 'किराया'], ['tools', 'Tools and machines', 'बर्तन और मशीन'], ['travel', 'Travel and delivery', 'आना-जाना और डिलीवरी'], ['help', 'Helper’s pay', 'मदद करने वाले का पैसा'], ['other', 'Something else', 'कुछ और']];
export const units: [string, string, string][] = [['kg', 'kg', 'किलो'], ['g', 'g', 'ग्राम'], ['litre', 'litre', 'लीटर'], ['ml', 'ml', 'मि.ली.'], ['pieces', 'pieces', 'पीस'], ['packets', 'packets', 'पैकेट']];

export const totals = (list: Pick<Entry, 'kind' | 'amount'>[]) => { let came = 0, spent = 0; for (const e of list) if (e.kind === 'spend') spent += e.amount; else came += e.amount; return { came, spent, left: came - spent }; };
/** Newest day first, each with its own entries and sums. */
export function byDay(list: Entry[]) {
  const days = new Map<string, Entry[]>();
  for (const e of [...list].sort((a, b) => b.day.localeCompare(a.day) || b.id - a.id)) days.set(e.day, [...(days.get(e.day) ?? []), e]);
  return [...days].map(([day, entries]) => ({ day, entries, ...totals(entries) }));
}
/** Where the money went, largest first. */
export function spentOn(list: Entry[]): [string, number][] {
  const sums = new Map<string, number>();
  for (const e of list) if (e.kind === 'spend') sums.set(e.about, (sums.get(e.about) ?? 0) + e.amount);
  return [...sums].sort((a, b) => b[1] - a[1]);
}
export const isLow = (s: Pick<Stock, 'qty' | 'low'>) => s.qty <= s.low;
/** '1.5', '0.25'... with no long tails like 0.30000000000000004. */
export const tidy = (n: number) => Math.round(n * 1000) / 1000;
