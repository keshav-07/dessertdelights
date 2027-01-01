/** Shared by the cart and the pages that fill it. */
import type { CakeProduct } from '../data/cake-catalogue.ts';
import { readWords, wordsOf, type OwnWords } from '../data/cake-about.ts';
import type { Site } from './live.ts';

/** Asks again for the owner's prices, past the browser's own copy. */
export const freshSite = (): Promise<Site | null> => fetch('/api/site', { cache: 'reload' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
/** Writes today's price wherever a page shows one: data-price-of="Mango" data-at="0", or data-at="bento". */
export function showPrices(list: CakeProduct[], within: ParentNode = document) {
  for (const el of within.querySelectorAll<HTMLElement>('[data-price-of]')) {
    const cake = list.find((c) => c.name === el.dataset.priceOf), at = el.dataset.at!;
    if (cake) el.textContent = `₹${(at === 'bento' ? cake.bento : cake.prices[Number(at)]!.rupees).toLocaleString('en-IN')}`;
  }
}
/** Puts the owner's own descriptions in place: data-words-of="Mango" data-words="line" (or "about"). */
export function showWords(own: OwnWords | undefined) {
  if (own) for (const el of document.querySelectorAll<HTMLElement>('[data-words-of]')) if (own[el.dataset.wordsOf!]) el.textContent = readWords(wordsOf(el.dataset.wordsOf!, own), document.documentElement.lang === 'hi')[el.dataset.words as 'line' | 'about'];
}
/** The name and number used for the last order, kept on this phone only. */
export const me = {
  get: (): { who?: string; phone?: string } => { try { return JSON.parse(localStorage.getItem('dd-me') ?? '{}') ?? {}; } catch { return {}; } },
  keep: (who: string, phone: string) => { try { localStorage.setItem('dd-me', JSON.stringify({ who, phone })); } catch { /* Only saves typing. */ } },
  forget: () => { try { localStorage.removeItem('dd-me'); } catch { /* Nothing was kept. */ } },
};
/** Adds an order to “Track order” on this phone. */
export function keepOrder(order: { no: string; token: string }) {
  try { const old = JSON.parse(localStorage.getItem('dd-orders') ?? '[]'); localStorage.setItem('dd-orders', JSON.stringify([{ no: order.no, token: order.token }, ...(Array.isArray(old) ? old : [])].slice(0, 10))); } catch { /* The link is also in the WhatsApp message. */ }
}
