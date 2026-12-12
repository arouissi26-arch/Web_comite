import { chromium } from 'playwright-core';

const BIN = '/tmp/chromium122';
const LIB = '/tmp/lib122/lib';

export async function navegador() {
  return chromium.launch({
    executablePath: BIN,
    env: { ...process.env, LD_LIBRARY_PATH: LIB },
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--single-process',
      '--no-zygote',
      '--headless=new',
    ],
  });
}

const url = process.argv[2];
const out = process.argv[3];
const ancho = Number(process.argv[4] ?? 1280);
const alto = Number(process.argv[5] ?? 900);

const b = await navegador();
const p = await b.newPage({ viewport: { width: ancho, height: alto } });
/* Se espera a las fuentes para que la captura no salga con la letra de reserva. */
await p.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
await p.evaluate(() => document.fonts?.ready).catch(() => {});
await p.waitForTimeout(500);
await p.screenshot({ path: out, fullPage: process.argv[6] === 'full' });
console.log('ok', out);
await b.close();
