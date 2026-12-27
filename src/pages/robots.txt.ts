import type { APIRoute } from 'astro';
/** Before launch pages carry noindex, so crawlers must be allowed in to see it. */
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n${site ? `\nSitemap: ${new URL('sitemap-index.xml', site)}\n` : ''}`);
