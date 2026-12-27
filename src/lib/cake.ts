/** Draws the live cake. Pure text output, so the build and the browser share it. */
import type { Lang } from './i18n.ts';

export const shapes = ['Round', 'Square', 'Heart'] as const;
export const occasions = ['Birthday', 'Anniversary', 'Wedding', 'Baby shower', 'Annaprashan', 'Other'] as const;
export const colours = [
  { name: 'Blush', hex: '#f9b4bd' },
  { name: 'Strawberry', hex: '#e2637c' },
  { name: 'Chocolate', hex: '#4a1f14' },
  { name: 'Cream', hex: '#fff1cf' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Sky', hex: '#9cc9e8' },
  { name: 'Mint', hex: '#a9d8bf' },
  { name: 'Lavender', hex: '#c5b0e0' },
  { name: 'Sunshine', hex: '#ffd166' },
] as const;

export const hindi: Record<string, string> = {
  Round: 'गोल', Square: 'चौकोर', Heart: 'दिल', 'Another shape': 'कोई और आकार',
  Birthday: 'जन्मदिन', Anniversary: 'सालगिरह', Wedding: 'शादी', 'Baby shower': 'गोद भराई', Annaprashan: 'अन्नप्राशन', Other: 'कुछ और',
  'One tier': 'एक मंज़िल', 'Two tiers': 'दो मंज़िल', 'Three tiers': 'तीन मंज़िल',
  Blush: 'हल्का गुलाबी', Strawberry: 'स्ट्रॉबेरी', Chocolate: 'चॉकलेट', Cream: 'क्रीम', White: 'सफ़ेद', Sky: 'आसमानी', Mint: 'पुदीना हरा', Lavender: 'लैवेंडर', Sunshine: 'पीला',
};

export interface CakeDesign {
  name: string;
  occasion: string;
  shape: string;
  tiers: number;
  colour: string;
}
export const defaultCake: CakeDesign = { name: '', occasion: 'Birthday', shape: 'Round', tiers: 2, colour: '#f9b4bd' };

const MAROON = '#600919';
const DARK = '#3d0710';
const escapeXml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const r = (n: number) => Math.round(n * 10) / 10;

/** 0 is black, 1 is white. */
export function luminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
}
/** Dark lettering on light cakes, cream lettering on dark ones. */
export const letterColour = (hex: string) => (luminance(hex) > 0.2 ? DARK : '#fff9e9');

const drips = [15, 28, 12, 23, 33, 14, 26, 19, 31];
function icing(x: number, w: number, base: (x: number) => number, room: number): string {
  const count = Math.max(4, Math.round(w / 25));
  const step = w / count;
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = x + i * step;
    const low = base(a + step / 2) + Math.min(drips[i % drips.length]!, room);
    d += `C${r(a + 1)} ${r(low + 6)} ${r(a + step - 1)} ${r(low + 6)} ${r(a + step)} ${r(base(a + step) + (i === count - 1 ? 0 : 5))}`;
  }
  return d;
}

function roundTier(w: number, h: number, bottom: number, side: string, top: string) {
  const x = 200 - w / 2, y = bottom - h, rx = w / 2, ry = w * 0.09, sx = x + w * 0.78;
  const curve = (at: number) => y + ry * Math.sqrt(Math.max(0, 1 - ((at - 200) / rx) ** 2));
  return `<path d="M${x} ${y}V${bottom}A${rx} ${r(ry)} 0 0 0 ${x + w} ${bottom}V${y}z" fill="${side}"/>` +
    `<path d="M${r(sx)} ${y}V${r(bottom + ry * 0.83)}A${rx} ${r(ry)} 0 0 0 ${x + w} ${bottom}V${y}z" fill="${DARK}" opacity=".13"/>` +
    `<path d="M${x} ${y}${icing(x, w, curve, h * 0.4)}A${rx} ${r(ry)} 0 0 0 ${x} ${y}z" fill="${top}"/>`;
}

function squareTier(w: number, h: number, bottom: number, side: string, top: string) {
  const depth = w * 0.11, x = r(200 - (w + depth) / 2), y = bottom - h, e = x + w;
  return `<path d="M${x} ${y}h${w}v${h}h${-w}z" fill="${side}"/>` +
    `<path d="M${e} ${y}l${r(depth)} ${r(-depth * 0.8)}v${h}l${r(-depth)} ${r(depth * 0.8)}z" fill="${side}"/>` +
    `<path d="M${e} ${y}l${r(depth)} ${r(-depth * 0.8)}v${h}l${r(-depth)} ${r(depth * 0.8)}z" fill="${DARK}" opacity=".2"/>` +
    `<path d="M${x} ${y}${icing(x, w, () => y, h * 0.4)}l${r(depth)} ${r(-depth * 0.8)}h${-w}z" fill="${top}"/>`;
}

function heartCake(side: string, top: string) {
  const h = 78, y = 200;
  return `<g transform="translate(200 ${y})"><path d="M-114-48v${h}C-114 ${h - 16}-70 ${h + 8} 0 ${h + 40}C70 ${h + 8} 114 ${h - 16} 114 ${h - 48}v${-h}z" fill="${side}"/>` +
    `<path d="M0 40v${h}C70 ${h + 8} 114 ${h - 16} 114 ${h - 48}v${-h}z" fill="${DARK}" opacity=".13"/>` +
    `<path d="M0 46C-70 11-114-14-114-48-114-90-40-94 0-60 40-94 114-90 114-48 114-14 70 11 0 46z" fill="${top}"/></g>`;
}

function topper(occasion: string, x: number, y: number) {
  const candle = (dx: number) => `<path d="M${dx - 3} 2h6v-32h-6z" fill="#e2637c"/><path class="flame" d="M${dx}-47q9 10 0 16-9-6 0-16" fill="#ffb71b"/>`;
  const heart = (dx: number, s: number) => `<path transform="translate(${dx}-22)scale(${s})" d="M0 22C-34-2-16-24 0-8 16-24 34-2 0 22z" fill="#e2637c" stroke="${MAROON}" stroke-width="2"/>`;
  const cherry = (dx: number) => `<circle cx="${dx}" cy="-6" r="9" fill="#a3122f"/><circle cx="${dx - 3}" cy="-9" r="2.5" fill="#fff" opacity=".8"/>`;
  const items: Record<string, string> = {
    Birthday: candle(-22) + candle(0) + candle(22),
    Wedding: heart(-13, 0.8) + heart(13, 0.8),
    Anniversary: heart(0, 1.15),
  };
  return `<g transform="translate(${x} ${y})">${items[occasion] ?? cherry(-20) + cherry(0) + cherry(20)}</g>`;
}

export function drawCake(design: CakeDesign): string {
  const side = /^#[0-9a-f]{6}$/i.test(design.colour) ? design.colour : defaultCake.colour;
  const top = luminance(side) > 0.72 ? '#fda7a8' : '#ffffff';
  const stand = `<path d="M178 326h44l12 34h-68z" fill="#450e14"/><ellipse cx="200" cy="320" rx="146" ry="15" fill="${MAROON}"/><ellipse cx="200" cy="314" rx="146" ry="14" fill="#fddfdd"/>`;
  const text = (x: number, y: number, width: number, size: number, fill: string) => {
    const fitted = r(Math.min(size, width / Math.max(1, [...design.name].length * 0.58)));
    return `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Yeseva One',Georgia,serif" font-size="${fitted}" fill="${fill}" data-fit="${width}">${escapeXml(design.name)}</text>`;
  };
  if (design.shape === 'Heart') return stand + heartCake(side, top) + topper(design.occasion, 200, 143) + text(200, 193, 168, 42, DARK);
  const tiers = Math.min(3, Math.max(1, design.tiers));
  const heights = [[128], [112, 74], [96, 62, 46]][tiers - 1]!;
  const widths = [216, 146, 88];
  const draw = design.shape === 'Square' ? squareTier : roundTier;
  let bottom = 306, out = '';
  heights.forEach((h, i) => {
    out += draw(widths[i]!, h, bottom, side, top);
    bottom -= h + (design.shape === 'Square' ? widths[i]! * 0.04 : 0);
  });
  const textX = design.shape === 'Square' ? 188 : 200;
  return stand + out + topper(design.occasion, 200, bottom) + text(textX, 306 - heights[0]! * 0.1, 180, Math.min(44, heights[0]! * 0.38), letterColour(side));
}

export function describeCake(d: CakeDesign, lang: Lang = 'en'): string {
  if (lang === 'hi') return `केक का स्केच: ${[hindi[d.occasion], hindi[d.shape], d.shape === 'Heart' ? '' : hindi[['One tier', 'Two tiers', 'Three tiers'][d.tiers - 1]!], d.name && `नाम ${d.name}`].filter(Boolean).join(', ')}`;
  const tiers = d.shape === 'Heart' ? '' : `${['one', 'two', 'three'][d.tiers - 1]} tier `;
  return `Sketch of a ${tiers}${d.shape.toLowerCase()} ${d.occasion === 'Other' ? '' : d.occasion.toLowerCase() + ' '}cake${d.name ? ` with the name ${d.name}` : ''}`;
}

/**
 * A design as link text. It goes after # in the address, a part browsers never send
 * to the website's server, so the name on the cake stays between the people sharing it.
 */
export const designToHash = (d: CakeDesign) =>
  `#${new URLSearchParams({ occasion: d.occasion, shape: d.shape, tiers: String(d.tiers), colour: d.colour, ...(d.name && { name: d.name }) })}`;

/** Reads a design link. Anything missing or tampered with is left out. */
export function designFromHash(hash: string): Partial<CakeDesign> {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const out: Partial<CakeDesign> = {};
  const name = p.get('name'), occasion = p.get('occasion'), shape = p.get('shape'), tiers = Number(p.get('tiers')), colour = p.get('colour');
  if (name) out.name = [...name].slice(0, 18).join('');
  if (occasion && (occasions as readonly string[]).includes(occasion)) out.occasion = occasion;
  if (shape && [...shapes, 'Another shape'].includes(shape)) out.shape = shape;
  if ([1, 2, 3].includes(tiers)) out.tiers = tiers;
  if (colour && /^#[0-9a-f]{6}$/i.test(colour)) out.colour = colour.toLowerCase();
  return out;
}
