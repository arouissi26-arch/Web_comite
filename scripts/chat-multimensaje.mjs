/**
 * chat-multimensaje.mjs — que el chat acepte VARIOS mensajes seguidos.
 *
 * EL FALLO QUE ESTO VIGILA
 * El pase de Cloudflare Turnstile sirve UNA vez. Si el chat no pide otro, el
 * primer mensaje pasa y el segundo se rechaza: «solo puedo mandar uno y tengo
 * que recargar». Se reportó así, tal cual.
 *
 * CÓMO SE PRUEBA SIN INTERNET
 * Se sustituye Cloudflare por un doble que se comporta igual: `reset()` borra
 * el campo y, un instante después, escribe un pase NUEVO. Así se comprueba lo
 * único que importa: que cada petición lleve un pase distinto del anterior.
 * El endpoint `/api/chat` también se sustituye: aquí no se prueba la IA, se
 * prueba el baile de los pases.
 *
 * Uso: `npx tsx scripts/chat-multimensaje.mjs` (con el servidor de desarrollo
 * en marcha en el puerto 4321).
 */
import { chromium } from 'playwright-core';

const b = await chromium.launch({
  executablePath: '/tmp/chromium122',
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/lib122/lib' },
  args: ['--no-sandbox'],
});
const ctx = await b.newContext({ viewport: { width: 1000, height: 900 } });

// ── DOBLE DE CLOUDFLARE: se comporta como el de verdad (pase de un solo uso).
await ctx.route('https://challenges.cloudflare.com/**', (route) =>
  route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
);
await ctx.addInitScript(() => {
  let n = 0;
  const campo = () => {
    let el = document.querySelector('input[name="cf-turnstile-response"]');
    if (!el) {
      el = document.createElement('input');
      el.type = 'hidden';
      el.name = 'cf-turnstile-response';
      document.body.appendChild(el);
    }
    return el;
  };
  window.turnstile = {
    reset() {
      const el = campo();
      el.value = '';
      setTimeout(() => {
        el.value = 'pase-' + ++n;
      }, 120);
    },
  };
  setTimeout(() => {
    window.turnstile.reset();
  }, 300);
});

const peticiones = [];
/*
 * Se sustituye /api/chat porque aquí NO se prueba la IA ni el contexto: se
 * prueba que cada mensaje lleve un pase nuevo de Turnstile y que un saludo no
 * acabe en regaño. El servidor real tiene sus propias pruebas (802).
 */
const enviados = [];
await ctx.route('**/api/chat', async (route) => {
  const cuerpo = JSON.parse(route.request().postData() || '{}');
  enviados.push(cuerpo.message);
  peticiones.push(cuerpo.turnstileToken);
  const esHola = /^(hola|bon dia|bones|buenas)[.,!\s]*$/i.test(cuerpo.message.trim());
  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      text: esHola
        ? 'Hola! Puc ajudar-te amb la vaga i els comunicats.'
        : `Respuesta al mensaje ${peticiones.length}`,
      refused: false,
    }),
  });
});

const p = await ctx.newPage();
await p.goto('http://127.0.0.1:4321/ca/xat/', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(900);

/* Si el compositor no está en la página, el resto no tiene sentido: se dice. */
if (!(await p.$('[data-chat-form]'))) {
  console.log('FALLO · no hay compositor de chat en /ca/xat/');
  await b.close();
  process.exit(1);
}
for (let i = 1; i <= 3; i++) {
  await p.fill('[data-chat-input]', `missatge ${i}`);
  await p.press('[data-chat-input]', 'Enter');
  await p.waitForTimeout(700);
}
console.log('tokens enviados:', JSON.stringify(peticiones));
const unicos = new Set(peticiones);
console.log(
  unicos.size === 3 && peticiones.every((t) => t.startsWith('pase-'))
    ? `OK · 3 mensajes con 3 pases DISTINTOS`
    : `FALLO · ${unicos.size} pases distintos de ${peticiones.length} envíos`,
);
/* Un saludo NO puede recibir el regaño de ámbito. */
const saludoOk = await (async () => {
  await p.fill('[data-chat-input]', 'hola');
  await p.press('[data-chat-input]', 'Enter');
  await p.waitForTimeout(700);
  const textos = await p.$$eval('.msg--ai .msg__text', (els) =>
    els.map((e) => e.textContent?.trim() ?? ''),
  );
  const ultima = textos[textos.length - 1] ?? '';
  return !/Només puc respondre|Solo puedo responder/i.test(ultima);
})();
console.log(
  saludoOk ? 'OK · «hola» recibe saludo, no regaño' : 'FALLO · «hola» sigue recibiendo el regaño',
);

const mensajes = await p.$$eval('.msg', (els) => els.length);
console.log('mensajes pintados en el hilo:', mensajes);
await b.close();
