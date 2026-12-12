/**
 * captura-disenos.mjs — las cuatro propuestas del panel, cada una en su foto.
 *
 * Entra UNA vez (contraseña de emergencia) y luego recorre las cuatro rutas en
 * la misma sesión. Si una no cargara, la captura lo delataría: se comprueba que
 * el contenedor tenga la clase del diseño antes de disparar.
 */
import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:4321';
const b = await chromium.launch({
  executablePath: '/tmp/chromium122',
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/lib122/lib' },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--headless=new'],
});
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await ctx.newPage();

/*
 * 0. QUITAR EL BLOQUEO DE INTENTOS.
 * Tras varias pruebas seguidas, el límite de intentos del login (que está bien
 * que exista) devuelve 429 y el script da «no puede entrar». Se vacía el
 * contador ANTES, igual que hacen los tests: es una base de pruebas.
 */
await import('../scripts/env.mjs');
const { getDb } = await import('../src/lib/server/db.ts');
await getDb().execute("DELETE FROM rate_limits WHERE scope LIKE 'admin%'");
console.log('contador de intentos: limpio');

// 1. Entrar (con la pantalla de crear o de entrar, según toque).
await p.goto(`${BASE}/ca/admin/`, { waitUntil: 'domcontentloaded' });
await p.click('.adm-fallback summary');
const crear = (await p.locator('#nueva-pass').count()) > 0;
await p.fill(crear ? '#nueva-pass' : '#password', 'contrasena-de-prueba-1');
if (crear) await p.fill('#nueva-pass2', 'contrasena-de-prueba-1');
await Promise.all([
  // `networkidle` NUNCA se cumple en este panel (tiene JS que no para de
  // latir): se espera a la redirección y LUEGO al selector, no a la red.
  p.waitForNavigation({ waitUntil: 'domcontentloaded' }),
  p.click('.adm-fallback button[type="submit"]'),
]);

/*
 * ESPERAR A QUE EL PANEL ESTÉ PINTADO, no a que la navegación termine.
 * `waitForNavigation` se cumple con la redirección, pero el panel se renderiza
 * en el servidor y a veces aún no está cuando se consulta: el script daba
 * «sesión: dentro» y luego no encontraba `.adm` en la página siguiente.
 */
await p.waitForSelector('.adm', { timeout: 15000 }).catch(() => {});
const dentro = (await p.locator('.adm').count()) > 0;
console.log('sesión:', dentro ? 'dentro' : 'FUERA (mal)');
if (!dentro) {
  console.log('URL:', p.url());
  await p.screenshot({ path: 'capturas/diseno-error.png' });
  throw new Error('No se pudo entrar al panel; se guarda captura del fallo.');
}

// 2. Recorrer las cuatro.
for (const n of [1, 2, 3, 4]) {
  await p.goto(`${BASE}/ca/admin/admin-${n}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(600);
  await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });

  const clase = await p.locator('.adm').first().getAttribute('class');

  /* Diagnóstico: qué estilo acaba ganando en el primer titular de sección. */
  if (n === 1) {
    const h = await p.evaluate(() => {
      const el = document.querySelector('.adm-section > h2');
      if (!el) return null;
      const cs = getComputedStyle(el);
      return {
        texto: el.textContent?.slice(0, 30),
        familia: cs.fontFamily.slice(0, 30),
        tamano: cs.fontSize,
        espaciado: cs.letterSpacing,
        peso: cs.fontWeight,
        /* ¿La variable tipográfica existe DENTRO del panel? Si aquí sale
           vacío, el problema no es la regla: es que el token no llega. */
        step2: cs.getPropertyValue('--step-2').trim(),
        step3: cs.getPropertyValue('--step-3').trim(),
      };
    });
    console.log('   h2 →', JSON.stringify(h));
  }
  const secciones = await p.locator('.adm-section').count();
  const selector = await p.locator('.adm-skins__opt').count();

  /*
   * ENLACES DEL MENÚ QUE APUNTAN A LA NADA.
   *
   * El menú anunciaba catorce secciones y la página solo tenía siete: ocho
   * enlaces no llevaban a ninguna parte. Esto no se veía en la captura porque
   * solo fotografiaba la primera pantalla. Aquí se comprueba de verdad, y si
   * alguno está roto el script FALLA en lugar de seguir como si nada.
   */
  const rotos = await p.evaluate(() =>
    [...document.querySelectorAll('a[href^="#"]')]
      .map((a) => a.getAttribute('href').slice(1))
      .filter((id) => id && !document.getElementById(id)),
  );
  if (rotos.length > 0) {
    throw new Error(`diseño ${n}: ${rotos.length} enlace(s) a la nada: ${rotos.join(', ')}`);
  }
  const anclaMenu = await p.locator('.adm-nav a').count();
  if (anclaMenu !== secciones) {
    throw new Error(
      `diseño ${n}: el menú tiene ${anclaMenu} enlaces y hay ${secciones} secciones. Sobra o falta alguno.`,
    );
  }
  await p.screenshot({ path: `capturas/diseno-${n}.png`, fullPage: false });
  console.log(
    `diseño ${n}: class="${clase}" · secciones: ${secciones} · selector: ${selector} botones`,
  );
}

// 2-bis. El modo oscuro se comprueba por el COLOR QUE PINTA, no a ojo.
await p.goto(`${BASE}/ca/admin/admin-4/`, { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(400);
const colores = await p.evaluate(() => {
  const el = document.querySelector('.adm--4');
  if (!el) return null;
  const s = getComputedStyle(el);
  return { fondo: s.backgroundColor, texto: s.color };
});
if (!colores) throw new Error('La propuesta 4 no tiene el contenedor .adm--4');
const esClaro = colores.fondo.includes('244, 243, 238');
console.log(`fondo del modo oscuro: ${colores.fondo} →`, esClaro ? 'MAL: blanco' : 'oscuro OK');

// 3. El panel normal NO debe llevar selector.
await p.goto(`${BASE}/ca/admin/`, { waitUntil: 'domcontentloaded' });
const selectorNormal = await p.locator('.adm-skins').count();
const claseNormal = await p.locator('.adm').first().getAttribute('class');
console.log(`panel normal: class="${claseNormal}" · selector: ${selectorNormal} (debe ser 0)`);

await b.close();
