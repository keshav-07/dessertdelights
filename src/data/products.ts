export interface CakePrice { size: '1 Pound' | '2 Pounds' | '3 Pounds'; rupees: number }
export interface Product {
  id: string;
  category: 'cakes' | 'bento-cakes';
  name: string;
  nameHi: string;
  prices: CakePrice[];
  image?: string;
}

/** Confirmed bakery prices. Images are intentionally blank until real product photos are added. */
export const products: Product[] = [
  { id: 'vanilla', category: 'cakes', name: 'Vanilla', nameHi: 'वनीला', prices: [{ size: '1 Pound', rupees: 400 }, { size: '2 Pounds', rupees: 800 }, { size: '3 Pounds', rupees: 1150 }] },
  { id: 'pineapple', category: 'cakes', name: 'Pineapple', nameHi: 'पाइनएप्पल', prices: [{ size: '1 Pound', rupees: 450 }, { size: '2 Pounds', rupees: 900 }, { size: '3 Pounds', rupees: 1300 }] },
  { id: 'butterscotch', category: 'cakes', name: 'Butterscotch', nameHi: 'बटरस्कॉच', prices: [{ size: '1 Pound', rupees: 450 }, { size: '2 Pounds', rupees: 900 }, { size: '3 Pounds', rupees: 1300 }] },
  { id: 'blueberry', category: 'cakes', name: 'Blueberry', nameHi: 'ब्लूबेरी', prices: [{ size: '1 Pound', rupees: 500 }, { size: '2 Pounds', rupees: 1000 }, { size: '3 Pounds', rupees: 1450 }] },
  { id: 'mango', category: 'cakes', name: 'Mango', nameHi: 'मैंगो', prices: [{ size: '1 Pound', rupees: 450 }, { size: '2 Pounds', rupees: 900 }, { size: '3 Pounds', rupees: 1300 }] },
  { id: 'chocolate-mousse', category: 'cakes', name: 'Chocolate mousse', nameHi: 'चॉकलेट मूस', prices: [{ size: '1 Pound', rupees: 550 }, { size: '2 Pounds', rupees: 1100 }, { size: '3 Pounds', rupees: 1600 }] },
  { id: 'mocha-coffee', category: 'cakes', name: 'Mocha coffee', nameHi: 'मोचा कॉफी', prices: [{ size: '1 Pound', rupees: 550 }, { size: '2 Pounds', rupees: 1100 }, { size: '3 Pounds', rupees: 1600 }] },
  { id: 'whipped-ganache', category: 'cakes', name: 'Whipped ganache', nameHi: 'व्हिप्ड गनाश', prices: [{ size: '1 Pound', rupees: 650 }, { size: '2 Pounds', rupees: 1300 }, { size: '3 Pounds', rupees: 1900 }] },
  { id: 'chocolate-truffle', category: 'cakes', name: 'Chocolate truffle', nameHi: 'चॉकलेट ट्रफल', prices: [{ size: '1 Pound', rupees: 800 }, { size: '2 Pounds', rupees: 1600 }, { size: '3 Pounds', rupees: 2350 }] },
  { id: 'rasmalai', category: 'cakes', name: 'Rasmalai', nameHi: 'रसमलाई', prices: [{ size: '1 Pound', rupees: 650 }, { size: '2 Pounds', rupees: 1300 }, { size: '3 Pounds', rupees: 1900 }] },
  { id: 'black-forest', category: 'cakes', name: 'Black forest', nameHi: 'ब्लैक फॉरेस्ट', prices: [{ size: '1 Pound', rupees: 550 }, { size: '2 Pounds', rupees: 1100 }, { size: '3 Pounds', rupees: 1600 }] },
  { id: 'white-forest', category: 'cakes', name: 'White forest', nameHi: 'व्हाइट फॉरेस्ट', prices: [{ size: '1 Pound', rupees: 600 }, { size: '2 Pounds', rupees: 1200 }, { size: '3 Pounds', rupees: 1750 }] },
  { id: 'red-velvet', category: 'cakes', name: 'Red velvet', nameHi: 'रेड वेलवेट', prices: [{ size: '1 Pound', rupees: 700 }, { size: '2 Pounds', rupees: 1400 }, { size: '3 Pounds', rupees: 2050 }] },
];

export const cakeFlavours = products.map(({ name, nameHi }) => ({ name, nameHi }));
