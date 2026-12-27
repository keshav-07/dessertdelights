import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Set SITE_URL to the live address at launch. Until then pages are marked noindex.
const site = process.env.SITE_URL || undefined;

export default defineConfig({
  site,
  trailingSlash: 'always',
  // Styles travel inside the page, which saves a round trip on slow mobile connections.
  build: { inlineStylesheets: 'always', assets: 'files' },
  integrations: site ? [sitemap({ filter: (page) => !page.includes('/box-card/') && !page.includes('/order/') && !page.includes('/admin/') })] : [],
});
