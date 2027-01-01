import { closedNotice, closedOn } from './shop.ts';
/** Puts the owner's changes on the page. The page is complete without this, so a lost connection only means older content. */
export interface Item { id: string; kind: 'cake' | 'menu'; category: string; name: string; name_hi: string; about: string; about_hi: string; price: number | null; unit: string; photo: string; home: number; hidden: number }
/** Changes to the menu's sections: new names, ones taken off, and ones the owner added. */
export interface Sections { names?: Record<string, { name: string; hi: string }>; hidden?: string[]; added?: string[] }
export interface Question { q: string; a: string; qh: string; ah: string }
/** A customer's idea beside the finished cake. */
export interface Story { before: string; after: string; title: string; hi: string }
export interface Site {
  texts?: Record<string, { en: string; hi: string }>; pictures?: Record<string, string>; fullDates?: string[]; daysOff?: number[]; openDates?: string[]; closedDates?: string[]; flavours?: { en: string; hi: string }[]; news?: string; newsHi?: string;
  sections?: Sections; questions?: Question[] | null; perKg?: number; festival?: import('./festival.ts').Choice; stories?: Story[]; cakePrices?: Record<string, number[]>; cakesOff?: string[]; cakeAbout?: import('../data/cake-about.ts').OwnWords; coupons?: boolean;
  items: Item[]; reviews: { name: string; stars: number; text: string; month: string }[];
}
export const site: Promise<Site | null> = fetch('/api/site', { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

const hi = document.documentElement.lang === 'hi';
const pick = (en: string, hindi: string) => (hi && hindi) || en;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: (Node | string)[]) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e; };
const cost = (i: Item) => (i.price ? `₹${i.price.toLocaleString('en-IN')}${i.unit ? ` / ${i.unit}` : ''}` : '');
export const groupOf = (occasion: string) => ({ Birthday: 'birthday', Anniversary: 'anniversary', Wedding: 'anniversary', 'Baby shower': 'baby', Annaprashan: 'baby' })[occasion] ?? 'treats';

function gallery(list: HTMLElement, items: Item[]) {
  const model = list.querySelector<HTMLElement>('li[data-id]')!.cloneNode(true) as HTMLElement;
  for (const i of items) {
    if (list.dataset.only && !i.hidden && groupOf(i.category) !== list.dataset.only) { list.querySelector(`li[data-id="${CSS.escape(i.id)}"]`)?.remove(); continue; }
    let li = list.querySelector<HTMLElement>(`li[data-id="${CSS.escape(i.id)}"]`);
    if (i.hidden) { li?.remove(); continue; }
    if (!li) {
      if (!i.photo) continue;
      li = model.cloneNode(true) as HTMLElement;
      li.dataset.id = i.id; li.classList.add('near');
      list.prepend(li);
    }
    const name = pick(i.name, i.name_hi), link = li.querySelector('a')!, view = li.querySelector<HTMLElement>('.view')!;
    li.dataset.groups = `all ${groupOf(i.category)}`;
    li.querySelector('b')!.textContent = name;
    view.setAttribute('aria-label', hi ? `बड़ा देखें: ${name}` : `See larger: ${name}`);
    if (i.photo) {
      const frame = li.querySelector('.photo')!;
      frame.classList.add('full');
      frame.replaceChildren(el('img', { src: `/photo/${i.photo}`, alt: name, loading: 'lazy', width: 600, height: 600 }));
      view.dataset.full = `/photo/${i.photo}`;
    }
    link.href = `${hi ? '/hi' : ''}/custom-cakes/?${new URLSearchParams({ ...(i.category && { occasion: i.category }), idea: hi ? `आपके ${name} जैसा` : `Like your ${name}`, ...(i.photo ? { reference: `/photo/${i.photo}` } : {}) })}`;
    link.querySelector('span:last-child')!.textContent = hi ? 'ऐसा केक बनवाएँ' : 'Make one like this';
    link.querySelector('.about')?.remove();
    const about = [pick(i.about, i.about_hi), cost(i)].filter(Boolean).join(' · ');
    if (about) link.querySelector('b')!.after(el('small', { className: 'about', textContent: about }));
  }
  const now = document.querySelector<HTMLElement>(`[data-filters="${list.id}"] [aria-pressed="true"]`)?.dataset.key ?? 'all';
  let shown = 0;
  for (const li of list.querySelectorAll<HTMLElement>('[data-groups]')) { li.hidden = !li.dataset.groups!.split(' ').includes(now); if (!li.hidden) shown++; }
  const last = list.querySelector<HTMLElement>('[data-fill]');
  if (last) last.dataset.fill = `${shown % 2 ? 'two' : ''} ${shown % 3 === 2 ? 'three' : ''}`;
}
function menu(list: HTMLElement, items: Item[]) {
  for (const li of list.querySelectorAll<HTMLElement>('li[id]')) {
    const mine = items.filter((i) => i.category === li.id && !i.hidden);
    if (!mine.length) continue;
    const dl = li.querySelector('dl') ?? el('dl');
    dl.replaceChildren(...mine.map((i) => {
      const about = pick(i.about, i.about_hi), name = el('dt', {}, pick(i.name, i.name_hi), ...(about ? [el('small', { textContent: about })] : []));
      const row = el('div', {}, name);
      if (i.photo) name.prepend(el('img', { src: `/photo/${i.photo}`, alt: '', loading: 'lazy', width: 56, height: 56 }));
      if (i.price) row.append(el('dd', {}, el('span', { textContent: i.unit }), el('b', { textContent: `₹${i.price.toLocaleString('en-IN')}` })));
      return row;
    }));
    const button = li.querySelector<HTMLAnchorElement>('.btn')!;
    if (!dl.isConnected) button.before(dl);
    if (button.host === 'wa.me' && mine.every((i) => i.price)) button.firstChild!.textContent = hi ? 'ऑर्डर करें' : 'Order';
  }
}
const askLink = (href: string, name: string) => { const u = new URL(href); u.searchParams.set('text', hi ? `नमस्ते Dessert Delights, मुझे ${name} चाहिए। कौन-से फ़्लेवर हैं और क़ीमत क्या है?` : `Hello Dessert Delights, I would like to order ${name}. What flavours and prices do you have?`); return u.href; };
/** The same sections appear on the menu (as rows) and on the homepage (as tiles). */
function sections({ names = {}, hidden = [], added = [] }: Sections) {
  for (const list of document.querySelectorAll<HTMLElement>('#menu-list, ul.tiles')) {
    const find = (id: string) => (list.id ? list.querySelector<HTMLElement>(`:scope > li[id="${CSS.escape(id)}"]`) : list.querySelector(`[data-pic="menu-${CSS.escape(id)}"]`)?.closest('li')) ?? null;
    const model = find('cookies');
    for (const id of added) {
      if (!model || !names[id]) continue;
      const li = model.cloneNode(true) as HTMLElement;
      li.classList.add('near');
      if (list.id) { li.id = id; li.dataset.groups = 'all treats'; li.querySelectorAll('dl, .small').forEach((x) => x.remove()); }
      const pic = li.querySelector<HTMLElement>('[data-pic]')!, link = li.querySelector('a')!;
      pic.dataset.pic = `menu-${id}`;
      if (!list.id) link.href = `${hi ? '/hi' : ''}/menu/#${id}`;
      list.append(li);
    }
    for (const [id, n] of Object.entries(names)) {
      const li = find(id), title = li?.querySelector(list.id ? 'h2' : 'a > span:last-child'), name = pick(n.name, n.hi), link = li?.querySelector('a');
      if (!title) continue;
      title.textContent = name;
      if (link?.host === 'wa.me') { link.href = askLink(link.href, name); const more = link.querySelector('.sr'); if (more) more.textContent = `: ${name}`; }
    }
    for (const id of hidden) find(id)?.remove();
  }
}
void site.then((s) => {
  if (!s) return;
  if (s.sections) sections(s.sections);
  const asked = document.querySelector<HTMLElement>('[data-questions]');
  if (asked && s.questions?.length) asked.replaceChildren(...s.questions.map((x, i) => el('details', { open: i === 0 }, el('summary', {}, el('h2', { textContent: pick(x.q, x.qh) })), el('p', { textContent: pick(x.a, x.ah) }))));
  for (const spot of document.querySelectorAll<HTMLElement>('[data-text]')) { const t = s.texts?.[spot.dataset.text!]; const words = t && pick(t.en, t.hi); if (words) spot.textContent = words; }
  if (s.daysOff?.length) for (const spot of document.querySelectorAll<HTMLElement>('[data-text="hours"]')) spot.textContent += hi ? `, ${closedOn(s.daysOff, 'hi')} को बंद` : `, closed on ${closedOn(s.daysOff, 'en')}`;
  for (const spot of document.querySelectorAll<HTMLElement>('[data-pic]')) {
    const id = s.pictures?.[spot.dataset.pic!];
    if (!id) continue;
    if (spot instanceof HTMLImageElement) { spot.src = `/photo/${id}`; spot.classList.add('own'); continue; }
    spot.classList.add('own'); spot.replaceChildren(el('img', { src: `/photo/${id}`, alt: spot.dataset.alt ?? '', loading: 'lazy' }));
  }
  const cakes = s.items.filter((i) => i.kind === 'cake').reverse(), rows = s.items.filter((i) => i.kind === 'menu').reverse();
  if (cakes.length) for (const list of document.querySelectorAll<HTMLElement>('[data-gallery]')) gallery(list, cakes);
  const card = document.getElementById('menu-list');
  if (card && rows.length) menu(card, rows);
  const shelf = document.querySelector<HTMLElement>('.reviews[data-own]'), one = shelf?.querySelector('li');
  if (shelf && one) for (const r of [...s.reviews].filter((x) => x.text).reverse()) {
    const li = one.cloneNode(true) as HTMLElement, stars = li.querySelector('svg')!;
    [...stars.querySelectorAll('path')].forEach((p, n) => { if (n >= r.stars) p.remove(); });
    stars.setAttribute('aria-label', hi ? `5 में से ${r.stars} स्टार` : `${r.stars} out of 5 stars`);
    li.querySelector('blockquote')!.textContent = r.text; li.querySelector('i')!.textContent = [...r.name][0] ?? ''; li.querySelector('b')!.textContent = r.name;
    li.querySelector('small')!.textContent = `${hi ? 'वेबसाइट' : 'Website order'}, ${new Date(`${r.month}-15T00:00Z`).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}`;
    shelf.prepend(li);
  }
  // Browsers hold the old first card in place, which would leave the shelf half scrolled.
  if (shelf) shelf.scrollLeft = 0;
  const closed = closedNotice(s, new Date().toLocaleDateString('en-CA'), hi ? 'hi' : 'en');
  if (closed) { document.querySelector('main')!.prepend(el('p', { className: 'news shut', textContent: closed })); for (const spot of document.querySelectorAll<HTMLElement>('[data-closed]')) { spot.textContent = closed; spot.hidden = false; } }
  const news = s.news && pick(s.news, s.newsHi ?? '');
  if (news) document.querySelector('main')!.prepend(el('p', { className: 'news', textContent: news }));
});
