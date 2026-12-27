export const categories = [
  { id: 'cakes', name: 'Cakes', hi: 'केक', ask: 'cakes' },
  { id: 'custom-cakes', name: 'Custom Cakes', hi: 'कस्टम केक', ask: 'a custom cake' },
  { id: 'brownies', name: 'Brownies', hi: 'ब्राउनी', ask: 'brownies' },
  { id: 'cupcakes', name: 'Cupcakes', hi: 'कपकेक', ask: 'cupcakes' },
  { id: 'muffins', name: 'Muffins', hi: 'मफ़िन', ask: 'muffins' },
  { id: 'cake-pops', name: 'Cake Pops', hi: 'केक पॉप', ask: 'cake pops' },
  { id: 'cakesicles', name: 'Cakesicles', hi: 'केकसिकल', ask: 'cakesicles' },
  { id: 'glass-cakes', name: 'Glass Cakes', hi: 'ग्लास केक', ask: 'glass cakes' },
  { id: 'dora-cakes', name: 'Dora Cakes', hi: 'डोरा केक', ask: 'dora cakes' },
  { id: 'cookies', name: 'Cookies', hi: 'कुकीज़', ask: 'cookies' },
  { id: 'cheesecakes', name: 'Cheesecakes', hi: 'चीज़केक', ask: 'cheesecakes' },
  { id: 'pastries', name: 'Pastries', hi: 'पेस्ट्री', ask: 'pastries' },
  { id: 'dessert-jars', name: 'Dessert Jars', hi: 'डेज़र्ट जार', ask: 'dessert jars' },
  { id: 'gift-hampers', name: 'Gift Hampers', hi: 'गिफ़्ट हैम्पर', ask: 'gift hampers' },
  { id: 'macarons', name: 'Macarons', hi: 'मैकरॉन', ask: 'macarons' },
] as const;
/** Categories with a real photo. The rest use a drawing until photos arrive. */
export const categoryPhotos: Partial<Record<CategoryId, string>> = { cakes: 'fruit', brownies: 'brownies', cupcakes: 'teacher', 'custom-cakes': 'heartrose' };
export type CategoryId = (typeof categories)[number]['id'];
