/*
 * ── QUÉ LE PASA AL CAPTCHA, DICHO EN LLANO ─────────────────────────────────
 *
 * Cloudflare Turnstile necesita DOS claves: una pública (la pinta el navegador)
 * y una secreta (la comprueba el servidor). Si falta una, el formulario de
 * contacto y el de suscripción rechazan todo, y desde fuera parece que «la web
 * está rota» sin más pistas.
 *
 * El caso que hace perder más tiempo es el tercero: las claves están puestas en
 * Vercel y aun así no funciona, porque las variables `PUBLIC_*` se leen al
 * CONSTRUIR el sitio. Guardarlas no cambia el HTML ya publicado: hay que volver
 * a desplegar. Aquí se reconoce ese caso y se dice con esas palabras.
 *
 * Esta función es pura a propósito: recibe los dos valores y devuelve el
 * diagnóstico. Así se puede probar cada caso sin levantar la web entera.
 */

/** Claves que Cloudflare publica para probar. Siempre aceptan: no protegen. */
export const CLAVES_DE_PRUEBA: ReadonlySet<string> = new Set([
  '1x00000000000000000000AA',
  '2x00000000000000000000AB',
  '1x00000000000000000000BB',
  '2x00000000000000000000BB',
  '3x00000000000000000000FF',
]);

/** Las sitekeys de verdad empiezan así. */
const PREFIJO_REAL = '0x4A';

export type EstadoTurnstile = 'nada' | 'sin-secreto' | 'sin-publica' | 'prueba' | 'rara' | 'ok';

export interface DiagnosticoTurnstile {
  estado: EstadoTurnstile;
  /** Título corto, sin jerga. */
  titulo: string;
  /** Qué pasa y qué consecuencias tiene, en dos o tres frases. */
  detalle: string;
  /** Los pasos, en orden. Vacío cuando ya está bien. */
  pasos: string[];
}

const REDEPLOY =
  'Después de añadirla, pulsa Redeploy en Vercel. NO basta con guardarla: el sitio se ' +
  'construye antes de abrirse y la clave tiene que estar en ese momento.';

export function diagnosticarTurnstile(
  siteKeyCruda: string | undefined,
  haySecreto: boolean,
): DiagnosticoTurnstile {
  const siteKey = (siteKeyCruda ?? '').trim();

  if (!siteKey && !haySecreto) {
    return {
      estado: 'nada',
      titulo: 'El captcha (Cloudflare) no está configurado',
      detalle:
        'Faltan las dos claves. Sin ellas, ni el formulario de contacto ni el de suscripción ' +
        'aceptan nada: el servidor los rechaza a propósito para no dejar la puerta abierta a los ' +
        'robots.',
      pasos: [
        'Entra en Cloudflare → Turnstile y copia la Site Key y la Secret Key.',
        'En Vercel → Settings → Environment Variables, añade PUBLIC_TURNSTILE_SITE_KEY (Site Key) y TURNSTILE_SECRET_KEY (Secret Key).',
        REDEPLOY,
      ],
    };
  }

  if (!haySecreto) {
    return {
      estado: 'sin-secreto',
      titulo: 'El captcha está a medias: falta la clave secreta',
      detalle:
        'El navegador puede pintar el widget con la Site Key, pero el servidor no puede ' +
        'comprobar el resultado sin TURNSTILE_SECRET_KEY. Todas las peticiones se rechazan.',
      pasos: [
        'En Cloudflare → Turnstile, copia la Secret Key (no la Site Key).',
        'Añádela en Vercel como TURNSTILE_SECRET_KEY.',
        REDEPLOY,
      ],
    };
  }

  if (!siteKey) {
    return {
      estado: 'sin-publica',
      titulo: 'El captcha está a medias: falta la clave pública',
      detalle:
        'El servidor puede comprobar, pero el navegador no puede pintar el widget sin ' +
        'PUBLIC_TURNSTILE_SITE_KEY. El formulario no envía porque no hay nada que resolver.',
      pasos: [
        'En Cloudflare → Turnstile, copia la Site Key.',
        'Añádela en Vercel como PUBLIC_TURNSTILE_SITE_KEY.',
        REDEPLOY,
      ],
    };
  }

  if (CLAVES_DE_PRUEBA.has(siteKey)) {
    return {
      estado: 'prueba',
      titulo: 'La clave del captcha es de PRUEBA',
      detalle:
        'Cloudflare publica unas claves de prueba que siempre aceptan el reto. Sirven para ' +
        'probar la web, pero no protegen de nada: cualquiera puede saltárselas.',
      pasos: [
        'Entra en Cloudflare → Turnstile → tu sitio (web-comite).',
        'Copia la Site Key de verdad, la que empieza por 0x4A.',
        'Sustitúyela en Vercel como PUBLIC_TURNSTILE_SITE_KEY.',
        REDEPLOY,
      ],
    };
  }

  if (!siteKey.startsWith(PREFIJO_REAL)) {
    /* No se repite la clave entera: basta con el principio para reconocerla. */
    return {
      estado: 'rara',
      titulo: 'La clave del captcha tiene una forma rara',
      detalle:
        `La Site Key empieza por «${siteKey.slice(0, 4)}», y las de Cloudflare empiezan por ` +
        '«0x4A». Es probable que se haya copiado mal (el botón de copiar de Cloudflare a veces ' +
        'corta) o que sea la clave de otro sitio.',
      pasos: [
        'En Cloudflare → Turnstile, abre tu sitio y pulsa «Copy sitekey» otra vez.',
        'Sustitúyela en Vercel como PUBLIC_TURNSTILE_SITE_KEY.',
        REDEPLOY,
      ],
    };
  }

  return {
    estado: 'ok',
    titulo: 'El captcha está configurado',
    detalle: 'Las dos claves están puestas y la pública tiene la forma correcta.',
    pasos: [],
  };
}
