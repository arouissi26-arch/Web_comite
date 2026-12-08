import { chromium } from 'playwright-core';
const BASE = process.argv[2] || 'http://127.0.0.1:4330';
const PATHS = [
  '/ca/',
  '/es/',
  '/ca/calendari/',
  '/ca/comunicats/2027-003/',
  '/ca/mapa/',
  '/ca/xat/',
  '/ca/contacte/',
  '/ca/subscripcio/',
];
const b = await chromium.launch({
  executablePath: '/tmp/chromium/package/bin/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--ozone-platform=headless'],
  env: {
    ...process.env,
    LD_LIBRARY_PATH: '/tmp/chromium/package/bin/lib:/tmp/chromium/package/bin/sw',
  },
});
console.log('ruta            LCP(s)  CLS    FCP(s)  bytes JS  transferido');
for (const path of PATHS) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  /* throttling móvil: 4G lenta (~1.6 Mbps, 150 ms RTT) */
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let jsBytes = 0;
  p.on('response', async (r) => {
    if ((r.headers()['content-type'] || '').includes('javascript')) {
      try {
        jsBytes += (await r.body()).length;
      } catch {
        /* cuerpo no disponible (caché): el JS del resto se sigue contando */
      }
    }
  });
  await p.addInitScript(() => {
    window.__lcp = 0;
    window.__cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__lcp = Math.max(window.__lcp, e.startTime);
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await p.goto(BASE + path, { waitUntil: 'load' });
  await p.waitForTimeout(2500); /* deja estabilizar LCP y CLS */
  const m = await p.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      lcp: window.__lcp,
      cls: window.__cls,
      fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
      transferred:
        performance.getEntriesByType('resource').reduce((s, r) => s + r.transferSize, 0) +
        (nav?.transferSize || 0),
    };
  });
  console.log(
    `${path.padEnd(26)} ${(m.lcp / 1000).toFixed(2).padStart(5)}  ${m.cls.toFixed(3)}  ${(m.fcp / 1000).toFixed(2).padStart(5)}  ${(jsBytes / 1024).toFixed(1).padStart(6)} KB  ${(m.transferred / 1024).toFixed(0)} KB`,
  );
  await ctx.close();
}
await b.close();
