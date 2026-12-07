#!/usr/bin/env node
/**
 * og.mjs — genera las imágenes Open Graph tipográficas (1200×630).
 *
 * Sin librerías de generación de OG (no se instala nada): se escribe un
 * SVG a mano con el sistema visual (papel, tinta, banda de marcador,
 * CCV en Archivo condensado) y se rasteriza a PNG con Chromium, que ya
 * está en el proyecto para las capturas.
 *
 * Resultado: public/og-ca.png y public/og-es.png, < 300 KB cada una
 * (WhatsApp recomprime pero no conviene pasar de ahí).
 *
 * Uso: node scripts/og.mjs
 */
import { readFileSync } from "node:fs";
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";

/**
 * Los colores NO se escriben aquí: se leen de tokens.css. Así la imagen OG
 * no puede desincronizarse del sistema y `check:tokens` sigue siendo la
 * única fuente de verdad del color.
 */
const tokensCss = readFileSync("src/styles/tokens.css", "utf8");
const color = (name) => {
  const match = tokensCss.match(new RegExp(`--${name}\\s*:\\s*(#[0-9a-fA-F]{3,8})`));
  if (!match) throw new Error(`Token --${name} no encontrado en tokens.css`);
  return match[1];
};
const colors = {
  paper: color("paper"),
  ink: color("ink"),
  mark: color("mark"),
  inkSoft: color("ink-soft"),
  alert: color("alert"),
};

const variants = [
  {
    file: "public/og-ca.png",
    eyebrow: "comissió de comunicació de vagues",
    title: ["Enllaç informatiu", "de vagues"],
    band: "informació · procediment · calendari",
    locale: "ca",
  },
  {
    file: "public/og-es.png",
    eyebrow: "comisión de comunicación de huelgas",
    title: ["Enlace informativo", "de huelgas"],
    band: "información · procedimiento · calendario",
    locale: "es",
  },
];

/** Archivo woff2 en base64 para que el SVG se dibuje con la fuente real. */
const fontB64 = readFileSync("public/fonts/archivo-latin-wdth-normal.woff2").toString("base64");

function svg({ eyebrow, title, band }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <style>
      @font-face {
        font-family: "ArchivoOG";
        src: url(data:font/woff2;base64,${fontB64}) format("woff2-variations");
        font-weight: 100 900;
        font-stretch: 62% 125%;
      }
      text { font-family: "ArchivoOG", sans-serif; }
    </style>
  </defs>
  <rect width="1200" height="630" fill="${colors.paper}"/>
  <!-- Wordmark con banda de marcador plana detrás de las letras -->
  <rect x="72" y="152" width="104" height="26" fill="${colors.mark}"/>
  <text x="72" y="178" font-size="64" font-weight="900" font-stretch="62%"
        letter-spacing="-1" fill="${colors.ink}">CCV</text>
  <!-- Etiqueta: minúsculas, sin eyebrow en mayúsculas -->
  <text x="72" y="118" font-size="24" font-weight="700" fill="${colors.inkSoft}">${eyebrow}</text>
  <!-- Titular -->
  <text x="72" y="300" font-size="104" font-weight="900" font-stretch="70%"
        letter-spacing="-3" fill="${colors.ink}"><tspan x="72" dy="0">${title[0]}</tspan><tspan x="72" dy="108">${title[1]}</tspan></text>
  <!-- Regla gruesa + dato subrayado -->
  <rect x="72" y="470" width="1056" height="6" fill="${colors.ink}"/>
  <rect x="72" y="500" width="576" height="52" fill="${colors.mark}"/>
  <text x="88" y="536" font-size="30" font-weight="800" fill="${colors.ink}">${band}</text>
  <!-- Pie: dominio -->
  <text x="72" y="600" font-size="22" font-weight="700" fill="${colors.inkSoft}">comissio-de-vagues.cat</text>
</svg>`;
}

const browser = await puppeteer.launch({
  args: chromium.args,
  executablePath: await chromium.executablePath(),
  headless: true,
});

for (const v of variants) {
  const markup = svg(v);
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  await page.setContent(
    `<!doctype html><html><body style="margin:0;background:${colors.paper}">${markup}</body></html>`,
    { waitUntil: "load" },
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: v.file, omitBackground: false });
  await page.close();
  const size = readFileSync(v.file).length;
  console.log(`${v.file} ${(size / 1024).toFixed(0)} KB`);
  if (size > 300 * 1024) {
    console.warn(`  Aviso: ${v.file} supera 300 KB`);
    process.exitCode = 1;
  }
}

await browser.close();
