/**
 * Real five-star reviews from the bakery's Google profile, copied word for word on 27 December 2026.
 * '…' marks where a longer review was shortened. Never reword one. Remove a review if the customer asks.
 */
export interface Review { name: string; date: string; text: string }
export const reviews: Review[] = [
  { name: 'Saurav K.', date: '2025-10', text: 'I’ve been ordering cakes from here for a long time now and never felt disappointed. … I just send an idea, discuss it a bit and they bring it to life exactly how I imagine.' },
  { name: 'Simran J.', date: '2026-12', text: 'The sponge was super moist, the flavor was spot-on, and it looked amazing too. It’s hard to find cakes that taste this fresh and homemade. …' },
  { name: 'Aakanksha K.', date: '2026-05', text: '… It was moist, perfectly sweet, and all of our guests couldn’t stop asking where we ordered it from. …' },
  { name: 'Shweta G.', date: '2025-12', text: 'Such a delicious cake with fresh aroma and beautifully decorated aligned with the theme. Really a masterpiece 👏 😍.' },
  { name: 'Pushpak K.', date: '2026-05', text: 'Loved the texture and freshness of the cake. It felt homemade in the best way possible. Great job!' },
  { name: 'Abhilasha S.', date: '2025-09', text: '… So soft, so fresh, and so full of flavor – they just melt in your mouth and instantly lift your mood. …' },
];
/** Reviews that talk about Shruti herself, for her page. */
export const aboutShruti: Review[] = [
  { name: 'Aditya P.', date: '2025-11', text: 'Shruti is amazing! Ordered cake for my Dadi and she not only made a delicious cake but also delivered like a Pro! Dadi was delighted!' },
  { name: 'Aradhya K.', date: '2025-10', text: '… I am not even local but when I tasted her cake it was far better than those expensive bakeries that I have eaten. …' },
  { name: 'Nandita R.', date: '2025-10', text: 'Best taste,best design everything is so perfect and the baker so sweet and humble listens to your needs sincerely and deliver what we exactly need.' },
];
