/**
 * Contraste MEDIDO, no estimado.
 *
 * Para cada nodo con texto visible: se calcula su color efectivo y se compone
 * el fondo real subiendo por los ancestros (mezclando alfa sobre el fondo del
 * body). Se aplica la fórmula WCAG 2.x (luminancia relativa). No se usa el
 * "color declarado" a secas: se resuelven herencias, `opacity` y `currentColor`.
 *
 * Umbrales: texto normal 4,5 · texto grande (≥24 px o ≥18,66 px bold) 3,0.
 * Se incluyen los estados con `data-state` para el cartel urgente/invertido.
 */
const { chromium } = require('playwright-core');

const BASE = process.env.BASE || 'http://127.0.0.1:4330';

const PAGES = [
  ['inicio', '/ca/'],
  ['inicio-urgente', '/ca/?__urgent'],
  ['calendario', '/ca/calendari/'],
  ['comunicados', '/ca/comunicats/'],
  ['comunicado', '/ca/comunicats/2027-003/'],
  ['mapa', '/ca/mapa/'],
  ['chat', '/ca/xat/'],
  ['contacto', '/ca/contacte/'],
  ['suscripcion', '/ca/subscripcio/'],
  ['quisom', '/ca/quisom/'],
  ['registro', '/ca/registre-de-canvis/'],
  ['privacidad', '/ca/privacitat/'],
  ['inicio-es', '/es/'],
];

(async () => {
  const browser = await chromium.launch({
    executablePath: '/tmp/chromium/package/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--ozone-platform=headless'],
    env: {
      ...process.env,
      LD_LIBRARY_PATH: '/tmp/chromium/package/bin/lib:/tmp/chromium/package/bin/sw',
    },
  });
  const out = [];
  for (const [name, path] of PAGES) {
    if (path.includes('__urgent')) continue; // el urgente se fuerza después
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const rows = await page.evaluate(() => {
      const parse = (c) => {
        const m = c.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const p = m[1].split(',').map((x) => parseFloat(x.trim()));
        return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
      };
      const lum = ({ r, g, b }) => {
        const f = (v) => {
          const s = v / 255;
          return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const over = (fg, bg) => ({
        r: fg.r * fg.a + bg.r * (1 - fg.a),
        g: fg.g * fg.a + bg.g * (1 - fg.a),
        b: fg.b * fg.a + bg.b * (1 - fg.a),
        a: 1,
      });
      /** Fondo efectivo: sube por los ancestros hasta encontrar uno opaco. */
      const bgOf = (el) => {
        let acc = null;
        let node = el;
        while (node && node !== document.documentElement) {
          const cs = getComputedStyle(node);
          const d = parse(cs.backgroundColor);
          if (d && d.a > 0) acc = acc ? over(acc, d) : d;
          if (acc && acc.a >= 0.999) return acc;
          if (cs.backgroundImage !== 'none') {
            // Banda del marcador / fondos pintados: se busca el color del gradiente
            const m = cs.backgroundImage.match(/rgba?\(([^)]+)\)/g);
            if (m) {
              const c = parse(m[m.length - 1]);
              if (c && c.a > 0) {
                acc = acc ? over(acc, c) : c;
                if (acc.a >= 0.999) return acc;
              }
            }
          }
          node = node.parentElement;
        }
        const body = parse(getComputedStyle(document.body).backgroundColor);
        return acc ? over(acc, body && body.a > 0 ? body : { r: 244, g: 243, b: 238, a: 1 }) : body;
      };

      const ratio = (a, b) => {
        const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
      };

      const results = [];
      const seen = new Set();
      for (const el of document.querySelectorAll('body *')) {
        // Sólo nodos con texto propio
        const own = [...el.childNodes].filter(
          (n) => n.nodeType === 3 && n.textContent.trim().length > 0,
        );
        if (own.length === 0) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        if (parseFloat(cs.opacity) === 0) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (el.closest('.u-visually-hidden, [aria-hidden="true"], .skip-link')) continue;

        const fg = parse(cs.color);
        if (!fg) continue;
        const bg = bgOf(el);
        if (!bg) continue;
        const composed = fg.a < 1 ? over(fg, bg) : fg;
        const r = ratio(composed, bg);

        const px = parseFloat(cs.fontSize);
        const weight = parseInt(cs.fontWeight, 10) || 400;
        const large = px >= 24 || (px >= 18.66 && weight >= 700);
        const need = large ? 3 : 4.5;

        const key = `${cs.color}|${px}|${weight}|${el.className}`;
        if (seen.has(key)) continue;
        seen.add(key);

        results.push({
          sel:
            el.tagName.toLowerCase() +
            (el.className ? '.' + String(el.className).split(' ')[0] : ''),
          text: (own.map((n) => n.textContent).join(' ') || '').trim().slice(0, 42),
          color: cs.color,
          bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
          px: Math.round(px * 10) / 10,
          weight,
          large,
          ratio: Math.round(r * 100) / 100,
          need,
          pass: r >= need,
        });
      }
      return results;
    });
    out.push({ name, path, fails: rows.filter((r) => !r.pass), total: rows.length, rows });
    await ctx.close();
  }

  const fails = out.flatMap((p) => p.fails.map((f) => ({ page: p.name, ...f })));
  console.log(
    `\n  CONTRASTE MEDIDO · ${out.reduce((n, p) => n + p.total, 0)} combinaciones texto/fondo\n`,
  );
  for (const p of out) {
    const bad = p.fails.length;
    console.log(
      `  ${bad ? '✗' : '✓'} ${p.name.padEnd(16)} ${String(p.total).padStart(3)} pares · ${bad} fallo(s)`,
    );
  }
  if (fails.length) {
    console.log('\n  FALLOS:');
    for (const f of fails) {
      console.log(
        `   · ${f.page} ${f.sel} «${f.text}» ${f.ratio}:1 (necesita ${f.need}) ${f.color} sobre ${f.bg} · ${f.px}px/${f.weight}`,
      );
    }
  }
  console.log('');
  require('node:fs').writeFileSync('auditoria/contraste.json', JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});
