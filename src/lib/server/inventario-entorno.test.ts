/**
 * inventario-entorno.test.ts — EL INVENTARIO NO PUEDE MENTIR.
 *
 * POR QUÉ EXISTE
 * La página `/ca/admin/config` le dice al usuario, en su pantalla, qué variables
 * le faltan. Si esa lista se separa del código (alguien añade una variable y no
 * la apunta, o renombra una y se olvida de un sitio), la página diría «todo
 * puesto» mientras algo está roto — o al revés, mandaría a poner una variable
 * que ya no se lee en ningún sitio. Las dos cosas son peores que no tener página.
 *
 * QUÉ COMPRUEBA
 *   1. Toda variable leída en `src/` está en el inventario.
 *   2. Toda variable del inventario se lee de verdad en `src/`.
 *   3. Ningún nombre está repetido y ninguno usa el prefijo viejo CCV.
 *   4. `revisar()` se comporta: lo imprescindible es «falta», lo que tiene valor
 *      por defecto no genera ruido, y lo bloqueado por el dominio es «aviso».
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { VARIABLES, revisar, OBLIGATORIAS_AHORA } from './inventario-entorno';

/**
 * Todos los .ts/.astro/.mts de src/ y scripts/, menos los tests.
 *
 * Los scripts cuentan: `SINDICAT_SOURCES` solo se lee ahí, en el detector que
 * corre por cron. Si se mirara únicamente `src/`, el test la daría por fantasma
 * y la quitaría del inventario — y entonces el detector no se podría configurar.
 */
function archivosFuente(dir = 'src'): string[] {
  const out: string[] = [];
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) out.push(...archivosFuente(ruta));
    else if (/\.(ts|astro|mts|mjs)$/.test(ruta) && !ruta.includes('.test.')) out.push(ruta);
  }
  return out;
}

const FUENTES = [...archivosFuente('src'), ...archivosFuente('scripts')];

/**
 * Nombres que el código lee del entorno.
 *
 * Se aceptan las formas que usa el proyecto:
 *   process.env['NOMBRE'] · process.env.NOMBRE · import.meta.env.NOMBRE
 *   secret('NOMBRE')  — el helper de crypto.ts para los secretos HMAC
 */
function leidasEnCodigo(): Set<string> {
  const nombres = new Set<string>();
  for (const ruta of FUENTES) {
    /* Se ignora lo que va detrás de `//` o de un `*` de comentario: dentro de
       una explicación aparecen cosas como «process.env.PROD» o
       «process.env.DEV», y la regex las tomaba por variables de verdad. */
    const texto = readFileSync(ruta, 'utf8')
      .split('\n')
      .map((linea) => linea.replace(/\/\/.*$/, '').replace(/^\s*\*.*$/, ''))
      .join('\n');

    for (const m of texto.matchAll(/process\.env\[['"]([A-Z][A-Z0-9_]+)['"]\]/g)) {
      nombres.add(m[1] as string);
    }
    /* Forma sin corchetes, exigiendo que sea una lectura real: `process.env.X`
       seguido de fin, `?.`, `??`, `||`, `;`, `)` o comparación. Evita cazar
       texto suelto («process.env.PUBLIC_ + nombre»). */
    for (const m of texto.matchAll(/process\.env\.([A-Z][A-Z0-9_]+)(?=[\s?.?:;|&)\]]|$)/gm)) {
      nombres.add(m[1] as string);
    }
    for (const m of texto.matchAll(/import\.meta\.env\.([A-Z][A-Z0-9_]+)/g)) {
      nombres.add(m[1] as string);
    }
    for (const m of texto.matchAll(/secret\(['"]([A-Z][A-Z0-9_]+)['"]\)/g)) {
      nombres.add(m[1] as string);
    }
    /* `secret(keyName)` recibe el nombre por variable en los helpers de firma.
       No se intenta adivinar el tipo unión con una regex: basta con recoger
       los nombres que aparecen como valor por defecto de un parámetro
       (`key = secret('NOMBRE')`), que ya cubre la forma real del proyecto. */
  }
  nombres.delete('');
  return nombres;
}

/* Variables que el código lee pero NO se configuran a mano: son respaldos
   internos del cambio de nombre, o las pone Astro/Vercel sola. Se declaran
   aquí a propósito, con el motivo, en vez de ensanchar el test hasta que no
   compruebe nada. */
const NO_CONFIGURABLES = new Map<string, string>([
  ['CCV_CONTACT_INBOX_EMAIL', 'nombre viejo, se sigue aceptando como respaldo'],
  ['PUBLIC_CCV_EMAIL', 'nombre viejo, se sigue aceptando como respaldo'],
  ['NODE_ENV', 'la pone el entorno de ejecución'],
  ['VERCEL', 'la pone Vercel'],
  ['VERCEL_ENV', 'la pone Vercel'],
  ['VERCEL_URL', 'la pone Vercel'],
  ['CI', 'la pone el sistema de integración'],
  ['BASE_URL', 'la pone Astro en tiempo de build'],
  ['BASE_PATH', 'solo para la demo de GitHub Pages; en producción va vacía'],
  ['ALLOW_DEMO_INDEX', 'solo para la demo de GitHub Pages'],
  ['ALLOW_EXAMPLES', 'solo en local; en Vercel está PROHIBIDA (la bloquea el guardián)'],
  ['NODE_TLS_REJECT_UNAUTHORIZED', 'solo la fijan los scripts de prueba locales'],
  ['CHROME_PATH', 'solo para los scripts de captura'],
  ['PROD', 'aparece en un comentario explicativo, no es una lectura'],
  /* Estas las usan MIS scripts de prueba para pasar parámetros por la línea de
     órdenes. No son configuración de la web y no van en Vercel. */
  ['QUIEN', 'parámetro del script de capturas: nombre a mostrar'],
  ['COOKIE', 'parámetro del script de capturas: sesión ya abierta'],
  ['FAKE_TURSO_PORT', 'parámetro del Turso falso de pruebas'],
  ['FAKE_TURSO_LOG', 'parámetro del Turso falso de pruebas'],
]);

describe('inventario de variables de entorno', () => {
  const inventario = new Set(VARIABLES.map((v) => v.nombre));

  it('toda variable que lee el código está en el inventario', () => {
    const huerfanas = [...leidasEnCodigo()].filter(
      (n) => !inventario.has(n) && !NO_CONFIGURABLES.has(n),
    );
    expect(
      huerfanas,
      'Estas variables se leen en el código y no están en el inventario, así que ' +
        'la página de configuración no las pediría nunca. Añádelas a VARIABLES.',
    ).toEqual([]);
  });

  it('toda variable del inventario se lee de verdad en el código', () => {
    const leidas = leidasEnCodigo();
    const fantasmas = VARIABLES.filter((v) => !v.reservada && !leidas.has(v.nombre)).map(
      (v) => v.nombre,
    );
    expect(
      fantasmas,
      'Estas están en el inventario pero ya nadie las lee: mandarían a configurar ' +
        'una variable inútil, que es peor que no pedirla.',
    ).toEqual([]);
  });

  it('no hay nombres repetidos ni quedan con el prefijo viejo', () => {
    const nombres = VARIABLES.map((v) => v.nombre);
    expect(new Set(nombres).size, 'nombres repetidos en el inventario').toBe(nombres.length);
    expect(nombres.filter((n) => n.startsWith('CCV_'))).toEqual([]);
  });

  it('cada una explica qué pasa si falta y de dónde sale', () => {
    for (const v of VARIABLES) {
      expect(v.siFalta.length, `${v.nombre} sin explicar qué pasa si falta`).toBeGreaterThan(10);
      expect(v.donde.length, `${v.nombre} sin decir de dónde sale el valor`).toBeGreaterThan(5);
    }
  });

  it('las imprescindibles son las que se dicen que son', () => {
    /* Nueve, no diez: EMAIL_HMAC_SECRET estaba en la lista y se descubrió que
       el código no la lee (el hash de correo es sha256 sin secreto). Se quedó
       documentada como reservada y fuera de las que hay que poner. */
    expect(OBLIGATORIAS_AHORA.length).toBe(9);
    /* ADMIN_PASSWORD_HASH dejó de ser obligatoria al poder crear la contraseña
       desde el panel. Si alguien la volviera a marcar como imprescindible, la
       página pediría algo que ya no hace falta. */
    expect(OBLIGATORIAS_AHORA.map((v) => v.nombre)).not.toContain('ADMIN_PASSWORD_HASH');
  });
});

describe('revisar()', () => {
  it('con todo puesto no hay faltas', () => {
    expect(revisar(() => true)).toEqual([]);
  });

  it('una imprescindible que falta es «falta» y se nombra', () => {
    const h = revisar((n) => n !== 'SESSION_HMAC_SECRET');
    const falta = h.find((x) => x.variable === 'SESSION_HMAC_SECRET');
    expect(falta?.gravedad).toBe('falta');
    expect(falta?.mensaje).toContain('SESSION_HMAC_SECRET');
  });

  it('lo que tiene valor por defecto NO genera ruido', () => {
    /* Decir «te falta BREVO_DAILY_CAP» cuando el código usa 100 por defecto es
       la manera más rápida de que alguien deje de creerse los avisos. */
    const h = revisar((n) => n !== 'BREVO_DAILY_CAP' && n !== 'BREVO_SENDER_NAME');
    expect(h.map((x) => x.variable)).not.toContain('BREVO_DAILY_CAP');
    expect(h.map((x) => x.variable)).not.toContain('BREVO_SENDER_NAME');
  });

  it('lo que necesita el dominio es aviso, no falta', () => {
    const h = revisar((n) => !n.startsWith('BREVO_') && n !== 'CEFA_CONTACT_INBOX_EMAIL');
    const brevo = h.find((x) => x.variable === 'BREVO_API_KEY');
    expect(brevo?.gravedad).toBe('aviso');
    expect(brevo?.mensaje).toContain('dominio');
  });

  it('una reservada que falta no pide nada', () => {
    /* Si la página pidiera EMAIL_HMAC_SECRET, alguien generaría una clave de
       32 caracteres para una variable que nadie lee. */
    const h = revisar((n) => n !== 'EMAIL_HMAC_SECRET');
    expect(h.map((x) => x.variable)).not.toContain('EMAIL_HMAC_SECRET');
  });

  it('las opcionales que faltan no aparecen como problema', () => {
    const h = revisar((n) => !n.startsWith('TELEGRAM_') && !n.startsWith('GITHUB_'));
    expect(h.map((x) => x.variable).filter((n) => n.startsWith('TELEGRAM_'))).toEqual([]);
  });
});
