import { chromium } from 'playwright-core';
const b = await chromium.launch({
  executablePath: '/tmp/chromium/package/bin/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--ozone-platform=headless'],
  env: {
    ...process.env,
    LD_LIBRARY_PATH: '/tmp/chromium/package/bin/lib:/tmp/chromium/package/bin/sw',
  },
});
const OUT = 'auditoria/antes-despues';
/* 1. Cabecera a 320: marca comprimida y sello encima */
{
  const ctx = await b.newContext({ viewport: { width: 320, height: 240 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4360/ca/', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({
    path: `${OUT}/1-cabecera-320-antes.png`,
    clip: { x: 0, y: 0, width: 320, height: 70 },
  });
  const r = await p.evaluate(() => {
    const g = (s) => {
      const e = document.querySelector(s);
      const b = e.getBoundingClientRect();
      return Math.round(b.width) + 'x' + Math.round(b.height);
    };
    return {
      brand: g('.brand'),
      stamp: g('.stamp--compact'),
      lang: g('.lang-switch'),
      menu: g('.menu-toggle'),
    };
  });
  console.log('320 antes:', JSON.stringify(r));
  await ctx.close();
}
/* 2. Enlaces de texto: superficie táctil */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4360/ca/registre-de-canvis/', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(200);
  const a = await p.$('.log__doc a');
  const box = await a.boundingBox();
  const r = await p.evaluate(() => {
    const a = document.querySelector('.log__doc a');
    const b = a.getBoundingClientRect();
    const below = document.elementFromPoint(b.left + b.width / 2, b.bottom + 12);
    return {
      h: Math.round(b.height),
      clickable12pxBelow: !!below?.closest('a[href="' + a.getAttribute('href') + '"]'),
    };
  });
  console.log('enlace texto antes:', JSON.stringify(r));
  await p.screenshot({
    path: `${OUT}/2-enlace-44-antes.png`,
    clip: { x: 0, y: Math.max(0, box.y - 20), width: 390, height: 90 },
  });
  await ctx.close();
}
/* 3. Rojo fuera de urgencia */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4360/ca/contacte/', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(200);
  const el = await p.$('.ct__pending-tag');
  const box = await el.boundingBox();
  await p.screenshot({
    path: `${OUT}/3-rojo-antes.png`,
    clip: { x: 0, y: Math.max(0, box.y - 12), width: 390, height: 70 },
  });
  console.log(
    'rojo antes:',
    await p.evaluate(() => getComputedStyle(document.querySelector('.ct__pending-tag')).color),
  );
  await ctx.close();
}
/* 4. CLS del comunicado: se captura la primera visita (sin caché) */
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await p.goto('http://127.0.0.1:4360/ca/comunicats/2027-003/', { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  console.log('CLS antes:', await p.evaluate(() => window.__cls.toFixed(3)));
  await ctx.close();
}
await b.close();
