/**
 * admin-origen.test.ts — el panel no vuelve a quedarse sin poder entrar.
 *
 * EL FALLO
 *
 * Astro trae su propia comprobación anti-CSRF (`security.checkOrigin`, activa
 * por defecto). Compara el `Origin` del navegador con `url.origin` EN TEXTO
 * EXACTO. En cuanto la URL de la petición no coincide carácter a carácter con
 * el `Origin` —detrás de un proxy, o cuando el `Host` trae el puerto— responde:
 *
 *     403  Cross-site POST form submissions are forbidden
 *
 * Y esa respuesta es texto plano, sin página. El navegador se queda en la
 * misma pantalla: escribes la contraseña, pulsas «Entrar», y vuelves al
 * formulario sin ningún mensaje. Desde fuera se ve exactamente como «el admin
 * no funciona», y no hay nada en el panel que lo explique.
 *
 * LA DECISIÓN
 *
 * Se desactiva la de Astro porque la protección de verdad ya está en
 * `originAllowed()`, endpoint por endpoint: compara el `Origin` con el `Host`
 * de la petición (que un sitio ajeno no puede falsificar), normaliza el puerto
 * y las mayúsculas, y rechaza un `http://` en un sitio servido por https.
 *
 * Este test fija las dos mitades: que la de Astro está apagada y que la
 * nuestra sigue siendo estricta.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { originAllowed } from './server/admin-auth';

const config = readFileSync('astro.config.mjs', 'utf8');
/*
 * Los del PANEL comprueban el origen: son formularios que se envían desde una
 * página del propio sitio y escriben en la base con privilegios.
 */
const endpointsDelPanel = [
  'src/pages/api/admin/login.ts',
  'src/pages/api/admin/entrar-propietario.ts',
  'src/pages/api/admin/migrate.ts',
  'src/pages/api/admin/crear-propietari.ts',
  'src/pages/api/admin/request-link.ts',
  'src/pages/api/admin/contrasenya.ts',
  'src/pages/api/admin/toggle.ts',
  'src/pages/api/admin/publish.ts',
  'src/pages/api/admin/approve.ts',
];

/*
 * Los PÚBLICOS (contacto, suscripción, chat) NO comprueban el origen A
 * PROPÓSITO: los usa gente que puede llegar desde un enlace de fuera, y
 * bloquear por origen rompería casos legítimos. Su defensa es otra y es más
 * fuerte para lo que hacen: Turnstile (CAPTCHA) más un límite de envíos por IP.
 * Se comprueba que esa defensa sigue puesta, que es lo que importa.
 */
const endpointsPublicos = [
  'src/pages/api/contact.ts',
  'src/pages/api/subscribe.ts',
  'src/pages/api/chat.ts',
];

describe('la comprobación de origen del panel', () => {
  it('la de Astro está desactivada en la configuración', () => {
    /* Si alguien la vuelve a activar «por seguridad», el panel se rompe en
       producción y NO en local. Que el motivo esté escrito y probado. */
    expect(config).toContain('checkOrigin: false');
  });

  it('los endpoints del panel comprueban el origen ellos mismos', () => {
    /* Quitar la de Astro solo es seguro porque cada uno llama a la nuestra. */
    const sinComprobar = endpointsDelPanel.filter(
      (f) => !readFileSync(f, 'utf8').includes('originAllowed'),
    );
    expect(sinComprobar).toEqual([]);
  });

  it('los endpoints públicos se protegen con Turnstile y límite, no con origen', () => {
    /* Si algún día se les quita el CAPTCHA, esto avisa: se quedarían sin
       ninguna defensa, porque la de Astro ya no está. */
    for (const f of endpointsPublicos) {
      const src = readFileSync(f, 'utf8');
      expect(src).toContain('verifyTurnstile');
      expect(src).toContain('consume(');
    }
  });

  it('la nuestra acepta una petición legítima del mismo sitio', () => {
    const req = new Request('https://cefa.cat/api/admin/login', {
      method: 'POST',
      headers: { host: 'cefa.cat', origin: 'https://cefa.cat' },
    });
    expect(originAllowed(req)).toBe(true);
  });

  it('la nuestra acepta el mismo sitio con el puerto en el Host', () => {
    const req = new Request('https://cefa.cat/api/admin/login', {
      method: 'POST',
      headers: { host: 'cefa.cat:443', origin: 'https://cefa.cat' },
    });
    expect(originAllowed(req)).toBe(true);
  });

  it('la nuestra RECHAZA otro sitio', () => {
    const req = new Request('https://cefa.cat/api/admin/login', {
      method: 'POST',
      headers: { host: 'cefa.cat', origin: 'https://malo.example' },
    });
    expect(originAllowed(req)).toBe(false);
  });

  it('la nuestra RECHAZA sin Origin ni Referer', () => {
    const req = new Request('https://cefa.cat/api/admin/login', {
      method: 'POST',
      headers: { host: 'cefa.cat' },
    });
    expect(originAllowed(req)).toBe(false);
  });
});
