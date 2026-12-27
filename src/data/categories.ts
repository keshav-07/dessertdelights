export const categories = [
  { id: 'cakes', name: 'Cakes', ask: 'cakes' },
  { id: 'brownies', name: 'Brownies', ask: 'brownies' },
  { id: 'cupcakes', name: 'Cupcakes', ask: 'cupcakes' },
  { id: 'cookies', name: 'Cookies', ask: 'cookies' },
  { id: 'cheesecakes', name: 'Cheesecakes', ask: 'cheesecakes' },
  { id: 'pastries', name: 'Pastries', ask: 'pastries' },
  { id: 'dessert-jars', name: 'Dessert Jars', ask: 'dessert jars' },
  { id: 'custom-cakes', name: 'Custom Cakes', ask: 'a custom cake' },
  { id: 'gift-hampers', name: 'Gift Hampers', ask: 'gift hampers' },
  { id: 'macarons', name: 'Macarons', ask: 'macarons' },
] as const;
export type CategoryId = (typeof categories)[number]['id'];
