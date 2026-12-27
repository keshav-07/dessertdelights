export type Lang = 'en' | 'hi';
/** Every page under src/pages/[...lang]/ is built twice: at / in English and at /hi/ in Hindi. */
export const langPaths = [{ params: { lang: undefined } }, { params: { lang: 'hi' } }];
export const toLang = (value: string | undefined): Lang => (value === 'hi' ? 'hi' : 'en');
/** Picks the wording: t('Menu', 'मेन्यू'). Keeping both side by side stops them drifting apart. */
export const translator = (lang: Lang) => <T>(en: T, hi: T): T => (lang === 'hi' ? hi : en);
/** Adds /hi to internal links on Hindi pages. */
export const linker = (lang: Lang) => (path: string) => (lang === 'hi' ? `/hi${path}` : path);
