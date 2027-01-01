/** Discount codes the owner makes. The same sums are used in the cart, the service and the owner's app. */
export interface Coupon { code: string; kind: 'percent' | 'rupees'; value: number; min: number; until: string; once: boolean; on: boolean }
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
/** Rupees taken off. Never more than 90% of the order, and nothing below the smallest order. */
export const couponOff = (c: Pick<Coupon, 'kind' | 'value' | 'min'>, sum: number) => (sum < c.min ? 0 : Math.min(Math.floor(sum * 0.9), c.kind === 'percent' ? Math.round((sum * c.value) / 100) : c.value));
export const isLive = (c: Coupon, today: string) => c.on && (!c.until || c.until >= today);
export const isCoupon = (c: unknown): c is Coupon => {
  const x = c as Coupon;
  return Boolean(x) && typeof x === 'object' && typeof x.code === 'string' && x.code.length >= 3 && x.code === cleanCode(x.code) && Number.isInteger(x.value) && x.value >= 1
    && (x.kind === 'percent' ? x.value <= 90 : x.kind === 'rupees' && x.value <= 10_000) && Number.isInteger(x.min) && x.min >= 0 && x.min <= 100_000 && /^(\d{4}-\d\d-\d\d)?$/.test(x.until) && typeof x.once === 'boolean' && typeof x.on === 'boolean';
};
