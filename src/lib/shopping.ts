/** What the coming orders need from the kitchen, from what the owner wrote that one cake uses. */
import { cakeCatalogue, cartOrder, plain, type CartCake } from '../data/cake-catalogue.ts';
import { isLow, type Stock } from './money.ts';
import { kilosIn } from './shop.ts';

export interface Recipe extends Stock { uses: number; flavours: string[] }
type Baked = { details: Record<string, string> };
/** Counted once for each cake, whatever its weight. Everything else goes by the pound. */
export const byPiece = (unit: string) => unit === 'pieces' || unit === 'packets';
const same = (s: string) => plain(s).toLowerCase();

/** The cakes in an order with their weight in pounds. Null when the weight cannot be read, so nothing is guessed. */
export function cakesIn(o: Baked, perKg = 10): CartCake[] | null {
  const d = o.details, cart = cartOrder(d.what);
  if (cart) return cart.items;
  const words = same([d.size, d.what].filter(Boolean).join(' ')), pound = words.match(/(\d+(?:\.\d+)?)\s*(?:pounds?|lbs?|पाउंड)/)?.[1];
  const pounds = pound ? Number(pound) : Math.round((kilosIn(d.size, perKg) || kilosIn(d.what, perKg)) * 2.2 * 10) / 10;
  if (!pounds) return null;
  const all = same([d.flavour, d.what, d.idea].filter(Boolean).join(' '));
  return [{ flavour: d.flavour && !/^(Another flavour|Help me choose)$/.test(d.flavour) ? d.flavour : cakeCatalogue.find((c) => [c.name, c.nameHi].some((n) => all.includes(same(n))))?.name ?? '', pounds, count: 1 }];
}
/** Cupcakes are left out: the owner writes what a cake uses, not a cupcake. The app lists those orders as not counted. */
export function needed(s: Pick<Recipe, 'unit' | 'uses' | 'flavours'>, cakes: CartCake[]): number {
  return cakes.filter((c) => !c.cupcakes).filter((c) => !s.flavours.length || s.flavours.some((f) => same(f) === same(c.flavour))).reduce((n, c) => n + s.uses * c.count * (byPiece(s.unit) ? 1 : c.pounds), 0);
}
/** One list to buy from: what the orders need beyond what is left, and what is running low anyway. */
export function toBuy<S extends Recipe>(stock: S[], orders: Baked[], perKg = 10) {
  const cakes = orders.flatMap((o) => cakesIn(o, perKg) ?? []);
  return stock.map((s) => {
    const need = Math.round(needed(s, cakes) * 1000) / 1000, step = byPiece(s.unit) || s.unit === 'g' || s.unit === 'ml' ? 1 : 100;
    return { s, need, short: Math.max(0, Math.ceil(Math.round((need - s.qty) * step * 1000) / 1000) / step) };
  }).filter((x) => x.short > 0 || isLow(x.s));
}
