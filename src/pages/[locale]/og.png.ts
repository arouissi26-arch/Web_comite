import { Buffer } from "node:buffer";
import type { APIContext } from "astro";
import sharp from "sharp";
import { getDictionary, type Locale } from "../../i18n/ui";
import { SITE } from "../../config/site";
export function getStaticPaths() { return SITE.locales.map((locale) => ({params:{locale}})); }
const escapeXml = (s:string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
export async function GET(context: APIContext) {
  const locale = context.params.locale as Locale;
  const d = getDictionary(locale);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#faf6ef"/><path d="M65 80H1135M65 550H1135" stroke="#1a1714" stroke-width="2"/><text x="70" y="145" fill="#b42318" font-size="26" font-family="sans-serif" font-weight="bold">CCV / ${escapeXml(locale.toUpperCase())}</text><text x="70" y="260" fill="#1a1714" font-size="62" font-family="sans-serif" font-weight="bold">Comissió de Comunicació</text><text x="70" y="340" fill="#1a1714" font-size="62" font-family="sans-serif" font-weight="bold">de Vagues<tspan fill="#b42318">.</tspan></text><text x="70" y="430" fill="#57534e" font-size="27" font-family="sans-serif">${escapeXml(d["site.tagline"])}</text></svg>`;
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), {headers:{"Content-Type":"image/png"}});
}
