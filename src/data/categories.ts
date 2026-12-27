export const categories = [
  { id: 'cakes', name: 'Cakes', hi: 'केक', ask: 'cakes' },
  { id: 'brownies', name: 'Brownies', hi: 'ब्राउनी', ask: 'brownies' },
  { id: 'cupcakes', name: 'Cupcakes', hi: 'कपकेक', ask: 'cupcakes' },
  { id: 'cookies', name: 'Cookies', hi: 'कुकीज़', ask: 'cookies' },
  { id: 'cheesecakes', name: 'Cheesecakes', hi: 'चीज़केक', ask: 'cheesecakes' },
  { id: 'pastries', name: 'Pastries', hi: 'पेस्ट्री', ask: 'pastries' },
  { id: 'dessert-jars', name: 'Dessert Jars', hi: 'डेज़र्ट जार', ask: 'dessert jars' },
  { id: 'custom-cakes', name: 'Custom Cakes', hi: 'कस्टम केक', ask: 'a custom cake' },
  { id: 'gift-hampers', name: 'Gift Hampers', hi: 'गिफ़्ट हैम्पर', ask: 'gift hampers' },
  { id: 'macarons', name: 'Macarons', hi: 'मैकरॉन', ask: 'macarons' },
] as const;
/** Categories with a real photo. The rest use a drawing until photos arrive. */
export const categoryPhotos: Partial<Record<CategoryId, string>> = { cakes: 'fruit', brownies: 'brownies', cupcakes: 'teacher', 'custom-cakes': 'heartrose' };
export type CategoryId = (typeof categories)[number]['id'];
