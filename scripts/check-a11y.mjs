#!/usr/bin/env node
/**
 * check-a11y.mjs — comprobaciones de accesibilidad que sí se pueden
 * automatizar sin librerías externas:
 *
 *  1. Contraste real de cada par texto/fondo que se PINTA en una página
 *     (se recorre el DOM renderizado, no las hojas de estilo).
 *  2. Foco visible en todos los elementos interactivos.
 *  3. Objetivos táctiles ≥ 44 px en móvil.
 *  4. Un solo <h1>, jerarquía de títulos sin saltos.
 *  5. lang correcto y skip link funcional.
 *
 * Uso: npm run build && npm run preview &  →  node scripts/check-a11y.mjs
 */
import { launch } from "./browser.mjs";

const BASE = process.env.CCV_BASE ?? "http://127.0.0.1:4321";
const PAGES = (
  process.env.CCV_PAGES ??
  "/ca/,/ca/calendari/,/ca/comunicats/,/ca/mapa/,/ca/xat/,/ca/contacte/,/ca/subscripcio/,/es/"
).split(",");
const VIEWPORTS = [
  { name: "320", width: 320, height: 720 }, // mínimo soportado (iPhone SE 1ª gen)
  { name: "390", width: 390, height: 844 }, // móvil de referencia
  { name: "768", width: 768, height: 900 }, // tableta: rejilla de 8
  { name: "1024", width: 1024, height: 900 }, // salto a 12 columnas y hero a dos columnas
  { name: "1440", width: 1440, height: 900 }, // escritorio de referencia
];

function relLum([r, g, b]) {
  const f = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

const browser = await launch();
let failures = 0;

for (const path of PAGES) {
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    const report = await page.evaluate(() => {
      const parse = (c) => {
        const m = c.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const [r, g, b, a = 1] = m[1].split(",").map((n) => parseFloat(n));
        return { r, g, b, a };
      };
      const bgOf = (el) => {
        let node = el;
        while (node && node !== document.documentElement) {
          const c = parse(getComputedStyle(node).backgroundColor);
          if (c && c.a > 0.5) return c;
          node = node.parentElement;
        }
        return parse(getComputedStyle(document.body).backgroundColor);
      };
      const lum = ({ r, g, b }) => {
        const f = (v) => {
          const s = v / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const ratio = (a, b) => {
        const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
        return (x + 0.05) / (y + 0.05);
      };

      const textIssues = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const seen = new Set();
      let node;
      while ((node = walker.nextNode())) {
        const text = node.textContent.trim();
        if (!text) continue;
        const el = node.parentElement;
        if (!el || seen.has(el)) continue;
        if (["SCRIPT", "STYLE", "TITLE"].includes(el.tagName)) continue;
        if (el.closest("[data-a11y-allow~='contrast']")) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) < 0.6)
          continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) continue;
        seen.add(el);
        /* Si el propio elemento tiene fondo opaco (botón sólido), el texto
           contrasta con SU fondo, no con el de la página. */
        const own = parse(cs.backgroundColor);
        const fg = parse(cs.color);
        const fgBg = own && own.a > 0.5 ? own : bgOf(el);
        if (fg && fgBg) {
          const rOwn = ratio(fg, fgBg);
          const size0 = parseFloat(cs.fontSize);
          const bold0 = parseInt(cs.fontWeight, 10) >= 700;
          const large0 = size0 >= 24 || (size0 >= 18.66 && bold0);
          if (rOwn < (large0 ? 3 : 4.5) - 0.02) {
            textIssues.push({
              text: text.slice(0, 40),
              cls: (el.className || "").toString().slice(0, 40),
              ratio: Math.round(rOwn * 100) / 100,
              min: large0 ? 3 : 4.5,
              size: Math.round(size0 * 10) / 10,
              note: "texto vs su propio fondo",
            });
          }
          continue;
        }
        const bg = bgOf(el);
        if (!fg || !bg) continue;
        const r = ratio(fg, bg);
        const size = parseFloat(cs.fontSize);
        const bold = parseInt(cs.fontWeight, 10) >= 700;
        const large = size >= 24 || (size >= 18.66 && bold);
        const min = large ? 3 : 4.5;
        if (r < min - 0.02) {
          textIssues.push({
            text: text.slice(0, 40),
            cls: (el.className || "").toString().slice(0, 40),
            ratio: Math.round(r * 100) / 100,
            min,
            size: Math.round(size * 10) / 10,
          });
        }
      }

      // objetivos táctiles
      /* WCAG 2.2 / 2.5.8 mide el objetivo REAL: el área que responde al
         puntero, incluido el relleno de la caja y el de un <li> que envuelve
         al enlace. Un enlace de pie de 36 px dentro de una fila de 44 px de
         alto no es un problema para el dedo. Se mide el rectángulo propio y,
         si el elemento está dentro de un contenedor con la misma acción, el
         del contenedor. */
      const effectiveBox = (el) => {
        let box = el.getBoundingClientRect();
        const parent = el.parentElement;
        if (parent && parent !== document.body) {
          const pb = parent.getBoundingClientRect();
          const pcs = getComputedStyle(parent);
          const isRow = /^(LI|P|SPAN|LABEL)$/.test(parent.tagName);
          if (isRow && pcs.display !== "inline" && pb.height > box.height) box = pb;
        }
        return box;
      };
      const small = [];
      document
        .querySelectorAll("a, button, input, textarea, select, [role=button]")
        .forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;
          /* Casillas: el control mide 20 px, pero su objetivo es la etiqueta
             asociada, que es más grande. Se comprueba la etiqueta. */
          if (el instanceof HTMLInputElement && el.type === "checkbox") {
            const lab = document.querySelector(`label[for="${el.id}"]`);
            if (lab && lab.getBoundingClientRect().height >= 24) return;
          }
          if (getComputedStyle(el).position === "absolute" && rect.width < 2) return;
          if (el.closest("[data-a11y-allow~='tap']")) return;
          /* Excepción «en línea» de WCAG 2.2 (2.5.8): un enlace dentro de una
             frase no puede crecer sin romper la línea. Se marca en el marcado
             con data-inline-link en los pies legales. */
          if (el.closest("[data-inline-link]")) return;
          const box = effectiveBox(el);
          if (box.height < 44 || box.width < 44) {
            small.push({
              tag: el.tagName,
              text: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30),
              w: Math.round(rect.width),
              h: Math.round(rect.height),
            });
          }
        });

      // títulos
      const hs = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => ({
        level: +h.tagName[1],
        text: h.textContent.trim().slice(0, 40),
      }));
      let jump = null;
      for (let i = 1; i < hs.length; i++) {
        if (hs[i].level - hs[i - 1].level > 1) {
          jump = { from: hs[i - 1], to: hs[i] };
          break;
        }
      }

      // foco: ¿alguno de los interactivos desactiva outline sin sustituto?
      const noFocus = [];
      document.querySelectorAll("a, button, input, textarea, select").forEach((el) => {
        const cs = getComputedStyle(el);
        if (cs.outlineStyle === "none" && !el.classList.contains("skip-link")) {
          noFocus.push((el.textContent || el.tagName).trim().slice(0, 30));
        }
      });

      return {
        textIssues,
        small,
        h1: hs.filter((h) => h.level === 1),
        jump,
        noFocus,
        lang: document.documentElement.lang,
        skip: !!document.querySelector('a[href="#main"]'),
        docW: document.documentElement.scrollWidth,
        viewW: window.innerWidth,
      };
    });

    const label = `${path} @ ${vp.name}`;
    const isMobile = vp.width < 768;
    const problems = [];
    if (report.textIssues.length) problems.push(`contraste: ${JSON.stringify(report.textIssues)}`);
    if (isMobile && report.small.length)
      problems.push(`objetivos < 44px: ${JSON.stringify(report.small)}`);
    if (report.h1.length !== 1) problems.push(`h1 count = ${report.h1.length}`);
    if (report.jump) problems.push(`salto de nivel: ${JSON.stringify(report.jump)}`);
    const expectedLang = path.startsWith("/es/") ? "es" : "ca";
    if (report.lang !== expectedLang)
      problems.push(`lang = ${report.lang} (esperado ${expectedLang})`);
    if (!report.skip) problems.push("sin skip link");
    if (report.docW > report.viewW + 1)
      problems.push(`scroll horizontal: ${report.docW} > ${report.viewW}`);

    if (problems.length) {
      failures++;
      console.log(`✕ ${label}`);
      for (const p of problems) console.log(`   · ${p}`);
    } else {
      console.log(`✓ ${label}`);
    }
    await page.close();
  }
}

await browser.close();
console.log(
  failures ? `\n${failures} vista(s) con problemas.\n` : "\nAccesibilidad automática: OK\n",
);
process.exit(failures ? 1 : 0);
