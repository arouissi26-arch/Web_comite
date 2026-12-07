import process from 'node:process';
import type { APIRoute, GetStaticPaths } from 'astro';
import { routes } from '../lib/routes';
import { loadContent } from '../lib/content';
export const getStaticPaths: GetStaticPaths = () => process.env.SITE_URL ? [{params:{sitemap:'sitemap'}}] : [];
export const GET: APIRoute = async ({site}) => {
 if(!site) return new Response('Site URL not configured', {status:404});
 const {statements}=await loadContent();
 const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const entries: {path:string;ca:string;es:string}[] = Object.values(routes).flatMap(route=>['ca','es'].map(lang=>({path:route[lang as 'ca'|'es'],ca:route.ca,es:route.es})));
 for(const item of statements) for(const lang of ['ca','es'] as const) entries.push({path:`/${lang}/${lang==='ca'?'comunicats':'comunicados'}/${item.id}`,ca:`/ca/comunicats/${item.id}`,es:`/es/comunicados/${item.id}`});
 const abs=(path:string)=>escape(new URL(path,site).href);
 const xml=entries.map(e=>`<url><loc>${abs(e.path)}</loc><xhtml:link rel="alternate" hreflang="ca" href="${abs(e.ca)}"/><xhtml:link rel="alternate" hreflang="es" href="${abs(e.es)}"/><xhtml:link rel="alternate" hreflang="x-default" href="${abs('/ca/')}"/></url>`).join('');
 return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${xml}</urlset>`,{headers:{'Content-Type':'application/xml; charset=utf-8'}});
};
