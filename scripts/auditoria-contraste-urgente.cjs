const { chromium } = require('playwright-core');
const BASE = process.argv[2];
(async () => {
  const b = await chromium.launch({
    executablePath: '/tmp/chromium/package/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--ozone-platform=headless'],
    env: {
      ...process.env,
      LD_LIBRARY_PATH: '/tmp/chromium/package/bin/lib:/tmp/chromium/package/bin/sw',
    },
  });
  for (const w of [390, 1440]) {
    const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage();
    await p.goto(BASE + '/ca/', { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    console.log(
      w,
      JSON.stringify(
        await p.evaluate(() => {
          const L = (c) => {
            const m = c.match(/[\d.]+/g).map(Number);
            const f = (v) => {
              const s = v / 255;
              return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
            };
            return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]);
          };
          const R = (a, c) => {
            const [h, l] = [L(a), L(c)].sort((x, y) => y - x);
            return Math.round(((h + 0.05) / (l + 0.05)) * 100) / 100;
          };
          const g = (sel, prop = 'color') => {
            const e = document.querySelector(sel);
            return e ? getComputedStyle(e)[prop] : null;
          };
          const out = {};
          const hero = document.querySelector('.hero');
          const bg = getComputedStyle(hero).backgroundColor;
          out.heroState = hero.className;
          out.heroBg = bg;
          for (const sel of [
            '.hero__digits',
            '.hero__unit',
            '.hero__date-text',
            '.hero__fact-k',
            '.hero__fact-v',
            '.hero h1',
          ]) {
            const c = g(sel);
            if (c) out[sel] = { color: c, ratio: R(c, bg) };
          }
          // sello urgente y botones del hero
          for (const sel of ['.hero .stamp', '.hero .btn--solid', '.hero .btn--text', '.urgency']) {
            const e = document.querySelector(sel);
            if (!e) continue;
            const cs = getComputedStyle(e);
            const ebg = cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? bg : cs.backgroundColor;
            out[sel] = { color: cs.color, bg: ebg, ratio: R(cs.color, ebg) };
          }
          // banner urgencia
          const ban = document.querySelector('.urgency');
          if (ban) {
            const c = getComputedStyle(ban).backgroundColor;
            out.bannerBg = c;
            const t = getComputedStyle(ban).color;
            out.bannerText = { color: t, ratio: R(t, c) };
          }
          // marcador (placa amarilla)
          const plate = document.querySelector('.hero .mark-plate');
          if (plate) {
            const cs = getComputedStyle(plate);
            out.plate = {
              color: cs.color,
              bg: cs.backgroundColor,
              ratio: R(cs.color, cs.backgroundColor),
            };
          }
          // registro del calendario: estado finalizada (ink-mute)
          return out;
        }),
        null,
        1,
      ),
    );
    await p.screenshot({ path: `/tmp/shots/audit-urg-${w}.png`, fullPage: false });
  }
  await b.close();
})();
