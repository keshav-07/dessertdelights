import type { CategoryId } from './categories.ts';

export interface Product {
  category: CategoryId;
  name: string;
  nameHi?: string;
  /** One line per size, in rupees: [{ size: 'Half kg', rupees: 0 }]. */
  prices: { size: string; sizeHi?: string; rupees: number }[];
  /** Only what the bakery has confirmed, for example 'Contains almonds'. */
  note?: string;
  noteHi?: string;
}

/**
 * The price list. Only add prices supplied by the bakery.
 * Until a category has products here, the menu asks customers to message for prices.
 */
export const products: Product[] = [];
