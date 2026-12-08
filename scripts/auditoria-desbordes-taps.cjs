/*
 * Auditoría mecánica: desbordes horizontales (con culpable) y objetivos
 * táctiles < 44 px. Recorre ambos idiomas en los 5 viewports del encargo.
 * No sustituye la revisión visual: señala dónde mirar.
 */
const { chromium } = require('playwright-core');

const BASE = process.argv[2] || 'http://127.0.0.1:4330';
const WIDTHS = [320, 390, 768, 1024, 1440];

const PATHS = [
  ['ca', '/ca/'],
  ['ca', '/ca/calendari/'],
  ['ca', '/ca/comunicats/'],
  ['ca', '/ca/comunicats/2027-003/'],
  ['ca', '/ca/mapa/'],
  ['ca', '/ca/xat/'],
  ['ca', '/ca/contacte/'],
  ['ca', '/ca/subscripcio/'],
  ['ca', '/ca/quisom/'],
  ['ca', '/ca/registre-de-canvis/'],
  ['ca', '/ca/privacitat/'],
  ['ca', '/ca/avis-legal/'],
  ['es', '/es/'],
  ['es', '/es/calendario/'],
  ['es', '/es/comunicados/2027-003/'],
  ['es', '/es/chat/'],
  ['es', '/es/contacto/'],
  ['es', '/es/suscripcion/'],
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

  const overflows = [];
  const taps = [];
  let checks = 0;

  for (const width of WIDTHS) {
    const ctx = await browser.newContext({
      viewport: { width, height: 900 },
      deviceScaleFactor: 1,
      hasTouch: width < 1024,
    });
    const page = await ctx.newPage();
    const consoleErrs = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrs.push(m.text().slice(0, 120));
    });
    page.on('pageerror', (e) => consoleErrs.push('pageerror: ' + e.message.slice(0, 120)));

    for (const [lang, path] of PATHS) {
      await page.goto(BASE + path, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(120);
      checks++;

      /* Desborde: qué elementos sobresalen del viewport. */
      const over = await page.evaluate((w) => {
        const docW = document.documentElement.scrollWidth;
        const out = [];
        if (docW > w + 1) {
          for (const el of document.querySelectorAll('body *')) {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            const right = r.right + window.scrollX;
            const left = r.left + window.scrollX;
            if (right > w + 1 || left < -1) {
              const cs = getComputedStyle(el);
              if (cs.position === 'fixed') continue;
              out.push({
                sel:
                  el.tagName.toLowerCase() +
                  (el.id ? '#' + el.id : '') +
                  (el.className && typeof el.className === 'string'
                    ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.')
                    : ''),
                right: Math.round(right),
                left: Math.round(left),
                width: Math.round(r.width),
                overflowX: cs.overflowX,
              });
            }
          }
        }
        /* hijos directos con scroll horizontal: culpable más probable */
        return { docW, items: out.slice(0, 8) };
      }, width);

      if (over.docW > width + 1) {
        overflows.push({ width, lang, path, docW: over.docW, items: over.items });
      }

      /* Objetivos táctiles: enlaces y botones visibles menores de 44×44.
         Para los enlaces de texto se mide el ÁREA REAL con hit-testing, que es
         lo que percibe el dedo: base.css añade un ::after de 44 px. */
      const small = await page.evaluate((w) => {
        const out = [];
        const nodes = document.querySelectorAll(
          'a[href], button, [role="button"], input[type="submit"], select, summary',
        );
        for (const el of nodes) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || cs.display === 'none') continue;
          if (r.bottom < 0 || r.top > document.documentElement.scrollHeight) continue;
          /* Los enlaces en línea dentro de un párrafo se excluyen: el criterio
             2.5.8 de WCAG exime el texto en línea. */
          if (el.tagName === 'A' && cs.display === 'inline' && el.closest('p, li, dd')) continue;
          if (r.height >= 44 && r.width >= 44) continue;

          /* Hit-test: ¿el dedo a 8 px por debajo (y por encima) del texto
             alcanza este mismo enlace? Sólo en móvil, donde hay puntero grueso. */
          let hit = r.height;
          if (w < 1024 && r.height < 44) {
            const cx = r.left + r.width / 2;
            el.scrollIntoView({ block: 'center' });
            const r2 = el.getBoundingClientRect();
            const y = r2.top + r2.height / 2;
            const probe = (yy) => {
              const t = document.elementFromPoint(cx, yy);
              return t ? !!t.closest('a, button') : false;
            };
            /* El área de base.css son 44 px CENTRADOS en la caja del enlace:
               si el texto mide 26, sobran 9 px arriba y 9 abajo. Se sondea a
               ±8, dentro de esa área; a ±16 se saldría y daría un falso
               negativo. */
            if (probe(y - 8) && probe(y + 8)) hit = 44;
          }
          if (hit >= 44) continue;

          const txt = (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 28);
          out.push({
            sel:
              el.tagName.toLowerCase() +
              (el.className && typeof el.className === 'string'
                ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
                : ''),
            txt,
            w: Math.round(r.width),
            h: Math.round(r.height),
          });
        }
        return out;
      }, width);

      for (const s of small) taps.push({ width, lang, path, ...s });
      if (consoleErrs.length) {
        console.log(`CONSOLA ${width} ${path}:`, [...new Set(consoleErrs)].join(' | '));
        consoleErrs.length = 0;
      }
    }
    await ctx.close();
  }

  console.log(`\n=== ${checks} cargas comprobadas ===`);
  console.log(`\nDESBORDES: ${overflows.length}`);
  for (const o of overflows) {
    console.log(`  ${o.width}px ${o.path} docW=${o.docW}`);
    for (const i of o.items)
      console.log(`     ${i.sel} [${i.left}..${i.right}] w=${i.width} ox=${i.overflowX}`);
  }

  console.log(`\nTAP <44: ${taps.length} casos`);
  const byKey = new Map();
  for (const t of taps) {
    const k = `${t.width}|${t.sel}|${t.w}x${t.h}`;
    if (!byKey.has(k)) byKey.set(k, { ...t, paths: new Set(), n: 0 });
    const e = byKey.get(k);
    e.paths.add(t.path);
    e.n++;
  }
  for (const [, t] of [...byKey].sort((a, b) => a[0].localeCompare(b[0]))) {
    console.log(
      `  ${t.width}px ${t.sel} ${t.w}x${t.h} «${t.txt}» en ${[...t.paths].slice(0, 3).join(', ')}${t.paths.size > 3 ? ` +${t.paths.size - 3}` : ''}`,
    );
  }

  await browser.close();
})();
