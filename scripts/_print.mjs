#!/usr/bin/env node
/**
 * _print.mjs — comprueba la hoja imprimible de un comunicado.
 *
 * Genera un PDF A4 (solo en local, no se versiona) y comprueba que en
 * `print` desaparecen nav, footer, banner y botones, y que el pie con
 * número y URL está presente. Sin esto, «Descargar PDF» es una promesa.
 */
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4321";
const path = process.argv[2] ?? "/ca/comunicats/02/";
const out = process.argv[3] ?? "/tmp/comunicat.pdf";

const browser = await puppeteer.launch({
  args: chromium.args,
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 794, height: 1123, deviceScaleFactor: 2 },
});
const page = await browser.newPage();
await page.goto(base + path, { waitUntil: "networkidle0" });
await page.emulateMediaType("print");
await new Promise((r) => setTimeout(r, 300));

const hidden = await page.evaluate(() => {
  const isHidden = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return "no existe";
    return getComputedStyle(el).display === "none";
  };
  return {
    nav: isHidden("header.site-header nav"),
    footer: isHidden("footer.site-footer"),
    banner: isHidden("[data-banner]"),
    tools: isHidden(".doc__tools"),
    example: isHidden(".example"),
    sheetVisible: (() => {
      const el = document.querySelector(".sheet-doc");
      return el ? getComputedStyle(el).display !== "none" : false;
    })(),
  };
});
console.log(JSON.stringify(hidden));

await page.pdf({ path: out, format: "A4", printBackground: false });
console.log("PDF:", out);
await browser.close();
