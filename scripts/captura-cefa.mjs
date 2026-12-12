import { chromium } from 'playwright';

const BASE = 'http://localhost:4321';
const browser = await chromium.launch({
  executablePath: '/tmp/chromium122',
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/lib122/lib' },
});
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

async function ver(ruta, archivo, etiqueta) {
  await page.goto(`${BASE}${ruta}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  // Sin animaciones: una captura con motion a medias no documenta nada.
  await page.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
  await page.screenshot({ path: archivo, fullPage: false });
  const marca = await page
    .locator('.brand__mark')
    .first()
    .innerText()
    .catch(() => '—');
  const pie = await page
    .locator('.site-footer__wordmark')
    .first()
    .innerText()
    .catch(() => '—');
  const nombre = await page
    .locator('.site-footer__name')
    .first()
    .innerText()
    .catch(() => '—');
  console.log(`${etiqueta}: marca=${marca.trim()} | pie=${pie.trim()} | ${nombre.trim()}`);
  return await page.title();
}

console.log('título CA:', await ver('/ca/', 'capturas/19-cefa-inicio-ca.png', 'CA'));
console.log('título ES:', await ver('/es/', 'capturas/20-cefa-inicio-es.png', 'ES'));

// Un comunicado: el número debe ser CEFA-2027-001 y no CCV ni doble guion.
await page.goto(`${BASE}/ca/comunicats/2027-001/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
await page.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
await page.screenshot({ path: 'capturas/21-cefa-comunicat.png' });

const cuerpo = await page.locator('body').innerText();
const refs = [...new Set(cuerpo.match(/[A-Z]{3,4}-\d{4}-\d{3}/g) ?? [])];
const doble = cuerpo.includes('--');
console.log('referencias en el comunicado:', refs.join(', ') || '(ninguna)');
console.log('¿quedan dobles guiones?', doble ? 'SÍ (mal)' : 'no');
console.log('¿aparece CCV?', /CCV/.test(cuerpo) ? 'SÍ (mal)' : 'no');

await browser.close();
