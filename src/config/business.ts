/** Everything about the bakery that may change. Edit here only. */
export const business = {
  name: 'Dessert Delights',
  phoneDisplay: '62022 07689',
  phone: '+916202207689',
  /** Country code first, digits only. Set to '' to hide every WhatsApp button. */
  whatsapp: '916202207689',
  street: 'Gajadhar Bhagat Road',
  landmark: 'near Vodafone Tower',
  town: 'Naugachhia',
  state: 'Bihar',
  postcode: '853204',
  hours: '10 AM to 9 PM',
  hoursHi: 'सुबह 10 से रात 9 बजे तक',
  addressHi: 'गजाधर भगत रोड, वोडाफ़ोन टावर के पास, नवगछिया, बिहार\u00a0853204',
  instagram: 'https://www.instagram.com/dessertdelights_10/',
  /** Google's own ID for the bakery, so links open the exact place. */
  maps: 'https://www.google.com/maps/search/?api=1&query=Dessert+Delights+Naugachhia&query_place_id=ChIJW5_O3iA78DkRHh8gqQXPhnE',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=Dessert+Delights+Naugachhia&destination_place_id=ChIJW5_O3iA78DkRHh8gqQXPhnE',
  writeReview: 'https://search.google.com/local/writereview?placeid=ChIJW5_O3iA78DkRHh8gqQXPhnE',
  geo: [25.3853847, 87.0998771] as [number, number],
  /** Delivery: firstRupees up to firstKm, then nextRupees for each kilometre started. Roads are taken as roadFactor times the straight line. Beyond farKm the bakery decides. */
  delivery: { firstKm: 2, firstRupees: 30, nextRupees: 20, roadFactor: 1.3, farKm: 20 },
  /** Hour the shop opens, 0 to 23. */
  opensAt: 10,
  /** Hour the shop closes, 0 to 23. After it, today can no longer be picked. */
  closesAt: 21,
  /** Usual days between ordering and the celebration. Anything sooner, today included, is a rush order the owner has to accept. */
  noticeDays: { cake: 1, custom: 2 },
  /** Dates that cannot take another cake, as 'YYYY-MM-DD'. */
  fullDates: [] as string[],
};
