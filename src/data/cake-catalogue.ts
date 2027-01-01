export interface CakePrice { size: string; sizeHi: string; rupees: number }
/** One line of an order: which flavour, how many pounds each, how many cakes. */
export interface CartCake { flavour: string; pounds: number; count: number }
export interface CakeProduct { name: string; nameHi: string; image: string; prices: CakePrice[] }

export const cakeCatalogue: CakeProduct[] = [
  { name: 'Vanilla', image: 'vanilla.webp', nameHi: 'वनीला', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 400 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 800 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1150 }] },
  { name: 'Pineapple', image: 'pineapple.webp', nameHi: 'पाइनएप्पल', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 450 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 900 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1300 }] },
  { name: 'Butterscotch', image: 'butterscotch.webp', nameHi: 'बटरस्कॉच', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 450 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 900 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1300 }] },
  { name: 'Blueberry', image: 'blueberry.webp', nameHi: 'ब्लूबेरी', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 500 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1000 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1450 }] },
  { name: 'Mango', image: 'mango.webp', nameHi: 'मैंगो', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 450 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 900 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1300 }] },
  { name: 'Chocolate mousse', image: 'chocolate-mousse.webp', nameHi: 'चॉकलेट मूस', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 550 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1100 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1600 }] },
  { name: 'Mocha coffee', image: 'mocha-coffee.webp', nameHi: 'मोका कॉफ़ी', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 550 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1100 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1600 }] },
  { name: 'Whipped ganache', image: 'whipped-ganache.webp', nameHi: 'व्हिप्ड गनाश', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 650 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1300 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1900 }] },
  { name: 'Chocolate truffle', image: 'chocolate-truffle.webp', nameHi: 'चॉकलेट ट्रफ़ल', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 800 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1600 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 2350 }] },
  { name: 'Rasmalai', image: 'rasmalai.webp', nameHi: 'रसमलाई', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 650 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1300 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1900 }] },
  { name: 'Black forest', image: 'black-forest.webp', nameHi: 'ब्लैक फ़ॉरेस्ट', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 550 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1100 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1600 }] },
  { name: 'White forest', image: 'white-forest.webp', nameHi: 'व्हाइट फ़ॉरेस्ट', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 600 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1200 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1750 }] },
  { name: 'Red velvet', image: 'red-velvet.webp', nameHi: 'रेड वेलवेट', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 700 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1400 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 2050 }] },
];

export const cakeFlavours = cakeCatalogue.map(({ name, nameHi }) => ({ name, nameHi }));
/** Bento cakes are priced at half the 1-pound cake price plus ₹50. */
export const bentoPrice = (onePoundRupees: number) => Math.round(onePoundRupees / 2) + 50;

/** Hindi names without the dot below a letter, so orders saved with an older spelling still match. */
export const plain = (s: string) => s.normalize('NFD').replace(/\u093c/g, '');

/** The cakes in a cart order, read from its saved lines, with our own prices. Null when a line is not one of ours, so a wrong total is never suggested. */
export function cartOrder(lines: string | undefined): { cakes: string; total: number; items: CartCake[] } | null {
  if (!lines?.startsWith('• ')) return null;
  const cakes: string[] = [], items: CartCake[] = []; let total = 0;
  for (const line of lines.split('\n')) {
    const [, name, size, count] = line.match(/^• (.+) — (.+) × (\d+) = /) ?? [], bento = /^(?:Bento|बेंटो) (.+)$/.exec(name ?? '')?.[1], cake = cakeCatalogue.find((c) => [c.name, c.nameHi].some((n) => plain(n) === plain(bento ?? name ?? '')));
    const rupees = bento ? cake && /^½ (?:Pound|पाउंड)$/.test(size ?? '') && bentoPrice(cake.prices[0]!.rupees) : cake?.prices.find((p) => p.size === size || p.sizeHi === size)?.rupees;
    if (!rupees) return null;
    total += rupees * Number(count); items.push({ flavour: cake!.name, pounds: bento ? 0.5 : parseInt(size!, 10), count: Number(count) }); cakes.push(`${name}, ${size}${Number(count) > 1 ? ` × ${count}` : ''}`);
  }
  return { cakes: cakes.join(' + '), total, items };
}
