import type { APIRoute } from 'astro';
import { withBasePath } from '../i18n/routes';

export const prerender = true;

export const GET: APIRoute = ({ site }) => {
  const sitemapLine = site ? `Sitemap: ${new URL(withBasePath('/sitemap-index.xml'), site).href}\n` : '';
  return new Response(`User-agent: *\nAllow: /\n${sitemapLine}`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
