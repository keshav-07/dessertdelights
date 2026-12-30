import type { Lang } from '../lib/i18n.ts';

export interface CakePrice { size: string; sizeHi: string; rupees: number }
export interface CakeProduct { name: string; nameHi: string; prices: CakePrice[] }

export const cakeCatalogue: CakeProduct[] = [
  { name: 'Vanilla', nameHi: 'वनीला', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 400 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 800 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1150 }] },
  { name: 'Pineapple', nameHi: 'पाइनएप्पल', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 450 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 900 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1300 }] },
  { name: 'Butterscotch', nameHi: 'बटरस्कॉच', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 450 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 900 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1300 }] },
  { name: 'Blueberry', nameHi: 'ब्लूबेरी', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 500 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1000 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1450 }] },
  { name: 'Mango', nameHi: 'मैंगो', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 450 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 900 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1300 }] },
  { name: 'Chocolate mousse', nameHi: 'चॉकलेट मूस', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 550 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1100 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1600 }] },
  { name: 'Mocha coffee', nameHi: 'मोका कॉफी', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 550 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1100 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1600 }] },
  { name: 'Whipped ganache', nameHi: 'व्हिप्ड गनाश', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 650 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1300 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1900 }] },
  { name: 'Chocolate truffle', nameHi: 'चॉकलेट ट्रफल', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 800 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1600 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 2350 }] },
  { name: 'Rasmalai', nameHi: 'रसमलाई', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 650 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1300 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1900 }] },
  { name: 'Black forest', nameHi: 'ब्लैक फॉरेस्ट', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 550 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1100 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1600 }] },
  { name: 'White forest', nameHi: 'व्हाइट फॉरेस्ट', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 600 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1200 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 1750 }] },
  { name: 'Red velvet', nameHi: 'रेड वेलवेट', prices: [{ size: '1 Pound', sizeHi: '1 पाउंड', rupees: 700 }, { size: '2 Pounds', sizeHi: '2 पाउंड', rupees: 1400 }, { size: '3 Pounds', sizeHi: '3 पाउंड', rupees: 2050 }] },
];

export const cakeFlavours = cakeCatalogue.map(({ name, nameHi }) => ({ name, nameHi }));
export const cakePriceLabel = (rupees: number, lang: Lang) => lang === 'hi' ? '₹' + rupees.toLocaleString('en-IN') : '₹' + rupees.toLocaleString('en-IN');
