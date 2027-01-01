export interface CakePrice { size: string; sizeHi: string; rupees: number }
/** One line of an order: which flavour, how many pounds each, how many cakes. */
export interface CartCake { flavour: string; pounds: number; count: number }
export interface CakeProduct { name: string; nameHi: string; /** Earlier names, so old carts and orders still match. */ was?: string[]; image: string; prices: CakePrice[]; /** One Bento cake, 250 to 300 grams. */ bento: number }

export const cakeCatalogue: CakeProduct[] = [
  { name: 'Vanilla', image: 'vanilla.webp', nameHi: 'वनीला', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 400 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 800 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1150 }], bento: 300 },
  { name: 'Pineapple', image: 'pineapple.webp', nameHi: 'पाइनएप्पल', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 450 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 900 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1300 }], bento: 300 },
  { name: 'Butterscotch', image: 'butterscotch.webp', nameHi: 'बटरस्कॉच', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 450 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 900 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1300 }], bento: 300 },
  { name: 'Blueberry', image: 'blueberry.webp', nameHi: 'ब्लूबेरी', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 500 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1000 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1450 }], bento: 320 },
  { name: 'Mango', image: 'mango.webp', nameHi: 'मैंगो', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 450 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 900 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1300 }], bento: 300 },
  { name: 'Chocolate mousse', image: 'chocolate-mousse.webp', nameHi: 'चॉकलेट मूस', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 550 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1100 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1600 }], bento: 350 },
  { name: 'Mocha coffee', image: 'mocha-coffee.webp', nameHi: 'मोका कॉफ़ी', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 550 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1100 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1600 }], bento: 350 },
  { name: 'Chocolate fudge', was: ['Whipped ganache', 'व्हिप्ड गनाश'], image: 'chocolate-fudge.webp', nameHi: 'चॉकलेट फ़ज', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 650 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1300 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1900 }], bento: 380 },
  { name: 'Chocolate truffle', image: 'chocolate-truffle.webp', nameHi: 'चॉकलेट ट्रफ़ल', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 800 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1600 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 2350 }], bento: 380 },
  { name: 'Rasmalai', image: 'rasmalai.webp', nameHi: 'रसमलाई', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 650 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1300 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1900 }], bento: 400 },
  { name: 'Black forest', image: 'black-forest.webp', nameHi: 'ब्लैक फ़ॉरेस्ट', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 550 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1100 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1600 }], bento: 350 },
  { name: 'White forest', image: 'white-forest.webp', nameHi: 'व्हाइट फ़ॉरेस्ट', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 600 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1200 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1750 }], bento: 350 },
  { name: 'Red velvet', image: 'red-velvet.webp', nameHi: 'रेड वेलवेट', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 700 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1400 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 2050 }], bento: 400 },
];

export const cakeFlavours = cakeCatalogue.map(({ name, nameHi }) => ({ name, nameHi }));

/** What a Bento cake weighs. Carts and orders from before January 2027 say ½ pound; those still count as the same cake. */
export const bentoSize = '250-300 g', bentoSizeHi = '250-300 ग्राम';
const bentoSizes = [bentoSize, bentoSizeHi, '½ Pound', '½ पाउंड'];

/** Hindi names without the dot below a letter, so orders saved with an older spelling still match. */
export const plain = (s: string) => s.normalize('NFD').replace(/\u093c/g, '');

/** The price list with the owner's own prices in place of the ones above: 1, 2 and 3 pounds, then the Bento cake. */
export const priced = (own: Record<string, number[]> | undefined): CakeProduct[] => cakeCatalogue.map((c) => ({ ...c, prices: c.prices.map((p, i) => ({ ...p, rupees: own?.[c.name]?.[i] ?? p.rupees })), bento: own?.[c.name]?.[3] ?? c.bento }));
/** The flavour behind a name in a cart, in either language, Bento or not. */
/** Words saved under a cake's old name, in its name today. */
export const nameNow = (v: string) => cakeCatalogue.reduce((text, c) => (c.was ?? []).reduce((x, old) => x.replaceAll(old, /[a-z]/i.test(old) ? c.name : c.nameHi), text), v);
export const flavourOf = (name: string, list = cakeCatalogue) => { const own = plain(name.replace(/^(?:Bento|बेंटो) /, '')); return list.find((c) => [c.name, c.nameHi, ...(c.was ?? [])].some((n) => plain(n) === own)); };
/** What one cake in a cart costs. Undefined when it is not one of ours. */
export function unitPrice(name: string, size: string, list = cakeCatalogue): number | undefined {
  const cake = flavourOf(name, list);
  if (/^(?:Bento|बेंटो) /.test(name)) return cake && bentoSizes.includes(size) ? cake.bento : undefined;
  return cake?.prices.find((p) => p.size === size || p.sizeHi === size)?.rupees;
}

/** The cakes in a cart order, read from its saved lines, with our own prices. Null when a line is not one of ours, so a wrong total is never suggested. `same` says whether the customer saw these prices. */
export function cartOrder(lines: string | undefined, list = cakeCatalogue): { cakes: string; total: number; items: CartCake[]; same: boolean } | null {
  if (!lines?.startsWith('• ')) return null;
  const cakes: string[] = [], items: CartCake[] = []; let total = 0, same = true;
  for (const line of lines.split('\n')) {
    const [, name = '', size = '', count, seen = ''] = line.match(/^• (.+) — (.+) × (\d+) = ₹([\d,]+)$/) ?? [], rupees = unitPrice(name, size, list);
    if (!rupees) return null;
    const sum = rupees * Number(count); total += sum; same &&= sum === Number(seen.replaceAll(',', ''));
    items.push({ flavour: flavourOf(name, list)!.name, pounds: bentoSizes.includes(size) ? 0.6 : parseInt(size, 10), count: Number(count) }); cakes.push(`${name}, ${size}${Number(count) > 1 ? ` × ${count}` : ''}`);
  }
  return { cakes: cakes.join(' + '), total, items, same };
}
