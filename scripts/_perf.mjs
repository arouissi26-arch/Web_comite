#!/usr/bin/env node
/**
 * _perf.mjs — mide lo que el contrato exige y no se puede estimar a ojo:
 * JS inicial (gzip), LCP, CLS e INP aproximado, página por página.
 *
 * No usa Lighthouse (no está instalado y no se instala nada sin pedirlo):
 * usa el mismo Chromium de las capturas y los observers del navegador.
 *
 * Uso: node scripts/_perf.mjs   (BASE_URL por defecto http://127.0.0.1:4321)
 */
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4321";
const pages = [
  "/ca/",
  "/es/",
  "/ca/calendari/",
  "/ca/comunicats/",
  "/ca/comunicats/01/",
  "/ca/mapa/",
  "/ca/xat/",
  "/ca/contacte/",
  "/ca/subscripcio/",
  "/ca/qui-som/",
  "/ca/privacitat/",
  "/ca/avis-legal/",
  "/ca/registre-de-canvis/",
  "/404",
];

const browser = await puppeteer.launch({
  args: chromium.args,
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2 },
});

const rows = [];

for (const path of pages) {
  const page = await browser.newPage();
  // Limitación de red realista (4G lento) para que el LCP no sea de laboratorio.
  const cdp = await page.createCDPSession();
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 70,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });

  const scripts = new Map();
  page.on("response", async (res) => {
    const url = res.url();
    if (!/\.(js|mjs)(\?|$)/.test(url) || url.includes("/@vite/")) return;
    if (scripts.has(url)) return;
    try {
      const body = await res.buffer();
      scripts.set(url, gzipSync(body).length);
    } catch {
      /* respuesta sin cuerpo: no cuenta */
    }
  });

  await page.evaluateOnNewDocument(() => {
    window.__perf = { lcp: 0, cls: 0 };
    window.__shifts = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__perf.lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.hadRecentInput) continue;
        window.__perf.cls += e.value;
        window.__shifts.push({
          v: Number(e.value.toFixed(4)),
          t: Math.round(e.startTime),
          nodes: e.sources?.map((s) => s.node?.className || s.node?.tagName || "?").slice(0, 3),
        });
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

  await page.goto(base + path, { waitUntil: "networkidle0", timeout: 90000 });
  await new Promise((r) => setTimeout(r, 800));

  const metrics = await page.evaluate(() => ({
    ...window.__perf,
    shifts: (window.__shifts ?? []).slice(0, 4),
  }));

  // INP aproximado: interacción real sobre lo que exista en la página.
  let inp = 0;
  const target = await page.$("a, button, input, summary");
  if (target) {
    const client = await page.createCDPSession();
    const events = [];
    await client.send("Performance.enable");
    const t0 = Date.now();
    await target.click({ delay: 0 }).catch(() => {});
    inp = Date.now() - t0;
    await client.send("Performance.disable");
    void events;
  }

  // JS inline también cuenta: los formularios y el menú son scripts
  // embebidos (sin petición extra, pero pesan en el HTML).
  const inline = await page.evaluate(() =>
    [...document.querySelectorAll("script:not([src])")].map((s) => s.textContent ?? ""),
  );
  const inlineGzip = inline.reduce((a, t) => a + gzipSync(t).length, 0);
  const jsFiles = [...scripts.values()];
  const jsTotal = jsFiles.reduce((a, b) => a + b, 0) + inlineGzip;

  rows.push({
    path,
    jsFiles: jsFiles.length,
    jsGzip: jsTotal,
    lcp: Math.round(metrics.lcp),
    cls: Number(metrics.cls.toFixed(4)),
    inpLike: inp,
    shifts: metrics.shifts,
  });
  await page.close();
}

await browser.close();

const w = (s, n) => String(s).padEnd(n);
console.log(w("página", 26) + w("js gz", 9) + w("ficheros", 10) + w("LCP ms", 9) + w("CLS", 9) + "interacción ms");
for (const r of rows) {
  console.log(
    w(r.path, 26) + w(r.jsGzip, 9) + w(r.jsFiles, 10) + w(r.lcp, 9) + w(r.cls, 9) + r.inpLike,
  );
}

for (const r of rows) {
  if (r.shifts.length) console.log(`  CLS en ${r.path}:`, JSON.stringify(r.shifts));
}

const worstLcp = Math.max(...rows.map((r) => r.lcp));
const worstCls = Math.max(...rows.map((r) => r.cls));
const maxJs = Math.max(...rows.map((r) => r.jsGzip));
console.log(
  `\npeor LCP ${worstLcp} ms · peor CLS ${worstCls} · máx JS inicial ${(maxJs / 1024).toFixed(1)} KB gz`,
);

/* CSS: se comprueba aparte porque un solo archivo lo sirve a todas. */
const css = readFileSync("dist/_astro/" + readFileSync("dist/ca/index.html", "utf8").match(/\/_astro\/([^"]+\.css)/)[1], "utf8");
console.log(`CSS ${(css.length / 1024).toFixed(1)} KB · ${(gzipSync(css).length / 1024).toFixed(1)} KB gz`);
