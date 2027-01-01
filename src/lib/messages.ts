/**
 * Every WhatsApp message about an order, ready for the owner to send. They all read the same way: a warm first line,
 * the order in short (WhatsApp shows *stars* as bold), what happens next, then one link.
 */
import { business } from '../config/business.ts';
import type { Lang } from './i18n.ts';
import { advanceDue, orderNo, priceNote, rupees, type Status } from './shop.ts';

export interface Told {
  id: number; name: string; status: Status; price: number | null; advance: number; paid: number; note: string;
  /** Photo of the finished cake. */
  cake?: string;
  /** The cake in a few words, in the customer's language. */
  what?: string; delivery?: boolean;
  /** Opening hours as the website shows them. */
  hours?: string;
}
type Part = string | false | 0 | null | undefined;
const letter = (name: string, hi: boolean, ...parts: Part[]) => [`${hi ? 'नमस्ते' : 'Hello'} ${name.trim()},`, ...parts.filter(Boolean), 'Dessert Delights'].join('\n\n');
const lines = (...parts: Part[]) => parts.filter(Boolean).join('\n');

/** For the step an order has just reached. `fresh` is a note the owner wrote just now. */
export function stepMessage(o: Told, link: string, lang: Lang, date: string, fresh = ''): string {
  const hi = lang === 'hi', t = (en: string, inHindi: string) => (hi ? inHindi : en), no = orderNo(o.id);
  const rest = o.price ? Math.max(0, o.price - o.paid) : 0, now = advanceDue(o), words = fresh || priceNote(o);
  const head = `*${t('Order', 'ऑर्डर')} ${no}*`, when = `${t('For', 'कब')}: ${date}`, price = o.price && `${t('Price', 'क़ीमत')}: *${rupees(o.price)}*`, got = o.paid > 0 && `${t('Received', 'मिल गए')}: ${rupees(o.paid)}`;
  const left = o.price && (rest ? `${t('Left to pay', 'बाक़ी')}: *${rupees(rest)}*${['confirmed', 'baking'].includes(o.status) ? t(', when you get the cake', ', केक लेते समय') : ''}` : t('Paid in full. Thank you!', 'पूरा भुगतान मिल गया। धन्यवाद!'));
  const see = `${t('See your order', 'अपना ऑर्डर देखें')}:\n${link}`;
  const say = (...parts: Part[]) => letter(o.name, hi, ...parts);
  switch (o.status) {
    case 'new': return say(t('Thank you, we have received your order.', 'धन्यवाद, हमें आपका ऑर्डर मिल गया है।'), lines(head, o.what, when), words, t('We will confirm it here soon.', 'हम जल्द यहीं पक्का करेंगे।'), see);
    case 'quoted': return say(
      t('Here is the price for your cake.', 'आपके केक की क़ीमत यह है।'), lines(head, o.what, when, price, got),
      now > 0 && (o.paid ? t(`To book it, please pay *${rupees(now)}* more.`, `बुकिंग के लिए *${rupees(now)}* और दें।`) : now === o.price ? t(`To book it, please pay *${rupees(now)}*.`, `बुकिंग के लिए *${rupees(now)}* दें।`) : t(`To book it, please pay *${rupees(now)}* in advance.`, `बुकिंग के लिए *${rupees(now)}* एडवांस दें।`)),
      words, `${t('Confirm here', 'यहाँ पक्का करें')}:\n${link}`);
    case 'confirmed': return say(t('Your order is confirmed. Thank you! ✅', 'आपका ऑर्डर पक्का हो गया है। धन्यवाद! ✅'), lines(head, o.what, when, got, left), words, see);
    case 'baking': return say(t('We have started making your cake.', 'आपका केक बनना शुरू हो गया है।'), lines(head, o.what, when), words, see);
    case 'ready': return say(
      t('Your cake is ready! 🎂', 'आपका केक तैयार है! 🎂'), lines(head, o.what, left), words,
      !o.delivery && lines(`${t('Pick it up from', 'यहाँ से ले जाएँ')}: ${t(`${business.street}, ${business.landmark}`, 'गजाधर भगत रोड, वोडाफ़ोन टावर के पास')}`, `${t('Open', 'समय')}: ${o.hours || t(business.hours, business.hoursHi)}`),
      o.cake || !o.delivery ? `${o.cake ? (o.delivery ? t('See its photo', 'केक की फ़ोटो देखें') : t('Photo and directions', 'फ़ोटो और रास्ता')) : t('Directions', 'रास्ता')}:\n${link}` : see);
    case 'done': return say(t('Thank you for your order. We hope you enjoyed the cake! 💛', 'आपके ऑर्डर के लिए धन्यवाद। उम्मीद है केक पसंद आया! 💛'), words, `${t('Tell us how it was', 'बताइए, कैसा लगा')}:\n${link}`);
    case 'cancelled': return say(
      // `fresh` here is a polite no to an order that was never booked.
      fresh, fresh ? t(`Your order ${no} for ${date} is not booked.`, `आपका ऑर्डर ${no} (${date}) बुक नहीं हुआ है।`) : t(`Your order ${no} for ${date} has been cancelled.`, `आपका ऑर्डर ${no} (${date}) रद्द कर दिया गया है।`),
      o.paid > 0 && t(`We will message you about the ${rupees(o.paid)} you paid.`, `आपके दिए ${rupees(o.paid)} के बारे में हम मैसेज करेंगे।`),
      !fresh && t('If you have a question, just reply here.', 'कुछ पूछना हो तो यहीं जवाब दें।'));
  }
}

/** The answer to a change the customer asked for. */
export function wishMessage(o: { id: number; name: string }, yes: boolean, link: string, lang: Lang, date: string): string {
  const hi = lang === 'hi', t = (en: string, inHindi: string) => (hi ? inHindi : en), no = orderNo(o.id);
  return letter(o.name, hi, yes ? t('Done, we have changed your order. ✅', 'हो गया, हमने आपका ऑर्डर बदल दिया है। ✅') : t('Sorry, we cannot make the change you asked for.', 'माफ़ कीजिए, हम यह बदलाव नहीं कर पाएँगे।'),
    lines(`*${t('Order', 'ऑर्डर')} ${no}*`, `${yes ? t('Now for', 'अब') : t('Still for', 'पहले की तरह')}: ${date}`), `${t('See your order', 'अपना ऑर्डर देखें')}:\n${link}`);
}

/** With a picture the bakery suggests. */
export function offerMessage(o: { id: number; name: string }, link: string, lang: Lang): string {
  const hi = lang === 'hi', t = (en: string, inHindi: string) => (hi ? inHindi : en);
  return letter(o.name, hi, t(`We have a design idea for your order *${orderNo(o.id)}*.`, `आपके ऑर्डर *${orderNo(o.id)}* के लिए हमारे पास एक डिज़ाइन है।`), `${t('See it and tell us if you like it', 'देखकर बताइए, कैसा लगा')}:\n${link}`);
}
