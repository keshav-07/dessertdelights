import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Set SITE_URL to the live address at launch. Until then pages are marked noindex.
const site = process.env.SITE_URL;

export default defineConfig({
  site,
  trailingSlash: 'always',
  integrations: site ? [sitemap({ filter: (page) => !page.includes('/box-card/') })] : [],
});
