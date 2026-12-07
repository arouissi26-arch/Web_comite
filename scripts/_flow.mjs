#!/usr/bin/env node
/**
 * _flow.mjs — capturas de ESTADOS INTERACTIVOS, no de páginas quietas.
 *
 * _shoot.mjs hace páginas completas a varios anchos. Esto hace lo otro:
 * abrir el menú, escribir en el xat, enviar el formulario vacío, mirar el
 * mapa. Son los sitios donde el diseño se rompe de verdad.
 *
 * Uso:
 *   node scripts/_flow.mjs                 # todos los flujos
 *   node scripts/_flow.mjs xat menu        # solo esos
 *
 * BASE_URL por defecto http://127.0.0.1:4321.
 */
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4321";
const only = process.argv.slice(2);
const browser = await puppeteer.launch({
  args: chromium.args,
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: null,
});

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(path, width) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: width < 768 ? 844 : 900, deviceScaleFactor: 1 });
  await page.goto(base + path, { waitUntil: "networkidle0", timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await wait(400);
  return page;
}

async function shot(page, name) {
  await page.screenshot({ path: `screenshots/${name}.png` });
  const info = await page.evaluate(() => {
    const d = document.documentElement;
    return {
      overflowX: d.scrollWidth > innerWidth + 1,
      h: d.scrollHeight,
      focus: document.activeElement?.tagName + (document.activeElement?.id ? `#${document.activeElement.id}` : ""),
    };
  });
  console.log(name, JSON.stringify(info));
}

const flows = {
  /** Menú abierto: 390 y 1440 (a 1440 no hay menú, debe haber nav). */
  async menu() {
    for (const w of [390, 768]) {
      const page = await open("/ca/", w);
      await page.click("[data-menu-toggle]");
      await wait(500);
      await shot(page, `flow-menu-${w}`);
      await page.keyboard.press("Escape");
      await wait(300);
      const closed = await page.evaluate(() => !document.querySelector("dialog[open]"));
      console.log(`  esc cierra el menú en ${w}px:`, closed);
      await page.close();
    }
  },

  /** Xat: pregunta real, respuesta, y el indicador de modo simulado. */
  async xat() {
    for (const w of [390, 1440]) {
      const page = await open("/ca/xat/", w);
      const chip = await page.$("[data-chip]");
      if (chip) await chip.click();
      await wait(900);
      const hasAnswer = await page.evaluate(
        () => document.querySelectorAll("[data-chat-log] > *").length,
      );
      await shot(page, `flow-xat-${w}`);
      console.log(`  mensajes en el registro (${w}px):`, hasAnswer);
      // Foco de teclado en el campo.
      await page.evaluate(() => document.querySelector("[data-chat-log]")?.scrollIntoView());
      await page.close();
    }
  },

  /** Contacto: enviar vacío → resumen de errores + campos marcados. */
  async contacte() {
    for (const w of [390, 1440]) {
      const page = await open("/ca/contacte/", w);
      const btn = await page.$("form button[type=submit]");
      if (btn) await btn.click();
      await wait(500);
      await shot(page, `flow-contacte-${w}`);
      const errs = await page.evaluate(() => ({
        summary: !!document.querySelector("[data-errors]:not([hidden])"),
        items: document.querySelectorAll("[data-errors-list] li").length,
        invalid: document.querySelectorAll("[aria-invalid=true]").length,
        focus: document.activeElement?.className,
      }));
      console.log(`  errores (${w}px):`, JSON.stringify(errs));
      await page.close();
    }
  },

  /** Mapa: pines, controles, foco de teclado en un pin. */
  async mapa() {
    for (const w of [390, 1440]) {
      const page = await open("/ca/mapa/", w);
      await page.evaluate(() => document.querySelector("#mapa, [data-map]")?.scrollIntoView());
      await wait(1500);
      const info = await page.evaluate(() => ({
        pins: document.querySelectorAll(".leaflet-marker-icon").length,
        controls: document.querySelectorAll(".leaflet-control-zoom a").length,
        tiles: document.querySelectorAll(".leaflet-tile").length,
      }));
      await shot(page, `flow-mapa-${w}`);
      console.log(`  mapa (${w}px):`, JSON.stringify(info));
      await page.close();
    }
  },

  /** Scroll: la barra de estado aparece al salir del cartel. */
  async estadi() {
    const page = await open("/ca/", 390);
    const posterH = await page.evaluate(
      () => document.querySelector("[data-hero-poster]")?.getBoundingClientRect().height ?? 0,
    );
    await page.evaluate((h) => window.scrollTo(0, h + 200), posterH);
    await wait(900);
    await shot(page, "flow-estat-390");
    const shown = await page.evaluate(() => {
      const el = document.querySelector("[data-statusbar]");
      if (!el) return "no bar";
      const r = el.getBoundingClientRect();
      return { hidden: el.hidden, h: Math.round(r.height), top: Math.round(r.top) };
    });
    console.log("  barra de estado al hacer scroll:", shown);
    await page.close();
  },
};

for (const [name, fn] of Object.entries(flows)) {
  if (only.length && !only.includes(name)) continue;
  console.log(`▶ ${name}`);
  try {
    await fn();
  } catch (error) {
    console.error(`  FALLO ${name}:`, error.message);
    process.exitCode = 1;
  }
}

await browser.close();
