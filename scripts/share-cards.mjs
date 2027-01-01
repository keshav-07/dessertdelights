// Makes the pictures WhatsApp shows when someone shares a cake's link: public/share/<cake>.jpg and <cake>-hi.jpg.
// Run it again after changing a cake's photo or name:  node scripts/share-cards.mjs  (needs Playwright and Chromium)
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { cakeCatalogue } from '../src/data/cake-catalogue.ts';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = (file, type) => `data:${type};base64,${readFileSync(new URL(`../${file}`, import.meta.url)).toString('base64')}`;
const font = (name) => url(`public/fonts/${name}.woff2`, 'font/woff2'), logo = url('src/assets/wordmark-light.webp', 'image/webp');
const cards = [...cakeCatalogue.map((c) => ({ slug: c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), image: c.image, en: `${c.name} cake`, hi: `${c.nameHi} केक` })), { slug: 'bento-cakes', image: 'bento.webp', en: 'Bento cakes', hi: 'बेंटो केक' }];
mkdirSync(new URL('../public/share', import.meta.url), { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of cards) for (const lang of ['en', 'hi']) {
  await page.setContent(`<style>
    @font-face{font-family:T;src:url(${font('YesevaOne-latin')})} @font-face{font-family:T;src:url(${font('RozhaOne-devanagari')});unicode-range:U+0900-097F,U+200C-200D} @font-face{font-family:B;src:url(${font('Figtree-latin')});font-weight:300 900}
    *{margin:0;box-sizing:border-box} body{display:grid;grid-template-columns:570px 630px;width:1200px;height:630px;background:radial-gradient(circle at 30% 40%,#8a1230,#600919 55%,#3c0710);color:#fff4e6;text-align:center}
    div{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding:36px} .logo{width:270px} h1{font:400 ${lang === 'hi' ? 70 : 66}px/1.12 T} p{font:600 27px/1.3 B,'Noto Sans Devanagari',sans-serif;color:#ffc4c4}
    .cake{width:630px;height:630px;object-fit:cover;border-radius:60px 0 0 60px}</style>
    <div><img class="logo" src="${logo}"><h1>${c[lang]}</h1><p>${lang === 'hi' ? 'घर का बना, 100% शाकाहारी' : 'Homemade, 100% vegetarian'}</p></div><img class="cake" src="${url(`public/${c.image}`, 'image/webp')}">`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: new URL(`../public/share/${c.slug}${lang === 'hi' ? '-hi' : ''}.jpg`, import.meta.url).pathname, type: 'jpeg', quality: 82 });
}
await browser.close();
