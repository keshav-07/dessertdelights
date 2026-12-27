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
  maps: 'https://www.google.com/maps/search/?api=1&query=Dessert+Delights+Gajadhar+Bhagat+Road+Naugachhia+853204',
  /** Fewest days between ordering and the celebration. */
  noticeDays: { cake: 1, custom: 2 },
  /** Dates that cannot take another cake, as 'YYYY-MM-DD'. */
  fullDates: [] as string[],
};
