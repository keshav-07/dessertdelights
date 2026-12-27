import type { CategoryId } from './categories.ts';
/** Flavours the bakery has confirmed it sells. Add one here and it shows on the menu, and in the cake form if it is under 'cakes'. */
export interface Flavour { id: string; hi: string }
const rasmalai = { id: 'Rasmalai', hi: 'रसमलाई' }, truffle = { id: 'Chocolate truffle', hi: 'चॉकलेट ट्रफ़ल' };
export const flavours: Partial<Record<CategoryId, Flavour[]>> = {
  cakes: [rasmalai, truffle],
  'custom-cakes': [rasmalai, truffle],
  pastries: [rasmalai, truffle],
  brownies: [{ id: 'Triple chocolate', hi: 'ट्रिपल चॉकलेट' }],
};
