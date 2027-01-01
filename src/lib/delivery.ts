import { business } from '../config/business.ts';
import type { Lang } from './i18n.ts';
import { rupees } from './shop.ts';

/** What the browser and the server both use, so the charge a customer sees is the charge that is saved. */
export const rate = business.delivery;
export interface Trip { km: number; /** 0 when it is too far to promise a charge. */ fee: number }

/** Delivery charge: one price for the first kilometres, then the same amount for each one started after that. */
export const deliveryFee = (km: number) => rate.firstRupees + rate.nextRupees * Math.max(0, Math.ceil(Math.round((km - rate.firstKm) * 10) / 10));

/** '25.38538,87.09988', or '' when it is not a place on the map. */
export function spotOf(v: unknown): string {
  const [, a, b] = String(v ?? '').match(/^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/) ?? [], lat = Number(a), lng = Number(b);
  return a && b && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? `${lat.toFixed(5)},${lng.toFixed(5)}` : '';
}
/** About how far it is by road. Roads bend, so the straight line is made a little longer. */
export function tripTo(spot: string): Trip | null {
  const place = spotOf(spot);
  if (!place) return null;
  const rad = Math.PI / 180, [lat = 0, lng = 0] = place.split(',').map(Number), [homeLat, homeLng] = business.geo;
  const h = Math.sin((lat - homeLat) * rad / 2) ** 2 + Math.cos(homeLat * rad) * Math.cos(lat * rad) * Math.sin((lng - homeLng) * rad / 2) ** 2;
  const km = Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * rate.roadFactor * 10) / 10;
  return { km, fee: km > rate.farKm ? 0 : deliveryFee(km) };
}
export const kmWords = (km: number | string, lang: Lang) => (lang === 'hi' ? `लगभग ${km} किमी` : `about ${km} km`);
/** "₹30 up to 2 km, then ₹20 for each extra km." */
export const rateWords = (lang: Lang) => (lang === 'hi' ? `${rate.firstKm} किमी तक ${rupees(rate.firstRupees)}, उसके बाद हर किमी के ${rupees(rate.nextRupees)}।` : `${rupees(rate.firstRupees)} up to ${rate.firstKm} km, then ${rupees(rate.nextRupees)} for each extra km.`);

/** Brings a DeliveryBox to life. `changed` runs when the place changes. */
export function deliveryBox(box: HTMLElement, lang: Lang, changed: () => void) {
  const hi = lang === 'hi', t = (en: string, inHindi: string) => (hi ? inHindi : en);
  const address = box.querySelector('textarea')!, ask = box.querySelector<HTMLButtonElement>('[data-locate]')!, out = box.querySelector<HTMLElement>('[data-trip]')!, error = box.querySelector<HTMLElement>('[data-place-error]')!, clear = box.querySelector<HTMLButtonElement>('[data-unlocate]')!;
  const first = ask.textContent!; let spot = '', trip: Trip | null = null;
  const show = () => {
    out.textContent = !trip ? '' : trip.fee ? t(`You are ${kmWords(trip.km, lang)} away. Delivery charge: ${rupees(trip.fee)}`, `आप ${kmWords(trip.km, lang)} दूर हैं। डिलीवरी चार्ज: ${rupees(trip.fee)}`) : t(`You are ${kmWords(trip.km, lang)} away. We will tell you on WhatsApp if we can deliver there, and the charge.`, `आप ${kmWords(trip.km, lang)} दूर हैं। वहाँ डिलीवरी हो पाएगी या नहीं, और चार्ज, हम WhatsApp पर बताएँगे।`);
    out.hidden = clear.hidden = !trip; ask.hidden = Boolean(trip); changed();
  };
  address.addEventListener('input', () => { error.textContent = ''; });
  clear.addEventListener('click', () => { spot = ''; trip = null; show(); ask.focus(); });
  ask.addEventListener('click', () => {
    error.textContent = '';
    const fail = (words: string) => { ask.disabled = false; ask.textContent = first; error.textContent = words; };
    const without = t('You can still order: write your address, and we will tell you the charge.', 'आप फिर भी ऑर्डर कर सकते हैं: अपना पता लिखें, चार्ज हम बता देंगे।');
    if (!navigator.geolocation) return fail(without);
    ask.disabled = true; ask.textContent = t('Finding you…', 'लोकेशन मिल रही है…');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      // A computer often only knows the town. That is not good enough to charge by.
      if (coords.accuracy > 1000) return fail(`${t('Your exact place could not be found.', 'आपकी सही जगह नहीं मिली।')} ${without}`);
      ask.disabled = false; ask.textContent = first; spot = spotOf(`${coords.latitude.toFixed(5)},${coords.longitude.toFixed(5)}`); trip = tripTo(spot); show(); address.focus({ preventScroll: true });
    }, (e) => fail(`${e.code === 1 ? t('Location is not allowed on this phone.', 'इस फ़ोन पर लोकेशन की अनुमति नहीं है।') : t('Your location could not be found.', 'आपकी लोकेशन नहीं मिली।')} ${without}`), { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });
  return {
    get address() { return address.value.trim(); }, get spot() { return spot; }, get trip() { return trip; },
    /** Says what is missing, and goes there. */
    check() { if (address.value.trim().length >= 5) return true; error.textContent = t('Write the address for delivery.', 'डिलीवरी का पता लिखें।'); address.focus(); return false; },
    reset() { address.value = ''; spot = ''; trip = null; show(); },
  };
}
