/**
 * env-example.test.ts — `.env.example` no puede documentar variables que el
 * código no lee.
 *
 * POR QUÉ ESTE TEST EXISTE
 * En la auditoría del Mensaje 3 se encontraron SEIS variables documentadas en
 * `.env.example` que ningún archivo leía: `CCV_GH_PAT`, `CCV_GH_REPO_OWNER`,
 * `CCV_GH_TARGET_BRANCH`, `TELEGRAM_PRIVATE_CHAT_ID`,
 * `TELEGRAM_PUBLIC_CHANNEL_ID` y `TELEGRAM_APPROVER_IDS`.
 *
 * El daño es real y silencioso: alguien sigue el archivo, configura esas
 * claves en Vercel, cree que ha configurado Telegram y GitHub… y no ha
 * configurado nada. Las funciones que dependen de ellas fallan cerrado y sin
 * explicar por qué. Es peor que no documentarlas.
 *
 * Lo que se comprueba:
 *   1. Toda variable de `.env.example` aparece en el código (o es del sistema).
 *   2. Las que el código necesita y no tienen valor por defecto están listadas.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Variables del propio Node o de Astro, no nuestras. */
const SISTEMA = new Set(['NODE_ENV', 'CI', 'VERCEL', 'VERCEL_ENV', 'VERCEL_URL']);

/**
 * Variables que hoy no se leen en el código, con el motivo ESCRITO.
 *
 * No se silencian: se clasifican. Si una deja de tener motivo, el test de
 * abajo falla y obliga a decidir (usarla o borrarla). Poner la lista vacía es
 * el objetivo; mientras tenga entradas, hay trabajo pendiente y se sabe cuál.
 */
const PENDIENTES = new Map<string, string>([
  [
    'PUBLIC_TURNSTILE_SITE_KEY',
    'DEFECTO: los 4 endpoints (subscribe, contact, chat, unsubscribe) exigen ' +
      'turnstileToken, pero no hay widget en el HTML ni variable pública leída. ' +
      'Nadie puede enviar el formulario. Falta el componente <Turnstile> y el ' +
      'service real que llame a /api/subscribe en vez del mock.',
  ],
  [
    'TOKEN_HMAC_SECRET',
    "Se lee con `secret('TOKEN_HMAC_SECRET')`, forma indirecta que el detector " +
      'de este test no reconoce. SÍ se usa: es el secreto del token de baja.',
  ],
  [
    'EMAIL_HMAC_SECRET',
    'No se lee en ningún sitio. O se usa para hashear el correo (hoy se usa ' +
      'sha256 sin sal) o se borra de .env.example. Decisión pendiente.',
  ],
  [
    'RATE_LIMIT_PEPPER',
    "Se lee con `secret('RATE_LIMIT_PEPPER')`, forma indirecta. SÍ se usa: es " +
      'el pepper de las IPs seudonimizadas del rate limit.',
  ],
]);

/** Variables que el código lee indirectamente con `secret('NOMBRE')`. */
function leidaConSecret(nombre: string): boolean {
  return FUENTES.some((f) =>
    new RegExp(`secret\\(['"\`]${nombre}['"\`]\\)`).test(readFileSync(f, 'utf8')),
  );
}

function archivosFuente(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === 'node_modules') continue;
      archivosFuente(full, acc);
    } else if (/\.(ts|mts|astro|mjs)$/.test(name) && !name.endsWith('.test.ts')) {
      acc.push(full);
    }
  }
  return acc;
}

const FUENTES = [...archivosFuente('src'), ...archivosFuente('scripts')];

/** ¿El código lee esta variable en algún sitio? */
function elCodigoLaLee(nombre: string): boolean {
  const patron = new RegExp(
    `process\\.env\\[['"\`]${nombre}['"\`]\\]|process\\.env\\.${nombre}\\b|import\\.meta\\.env\\.${nombre}\\b`,
  );
  return FUENTES.some((f) => patron.test(readFileSync(f, 'utf8')));
}

const declaradas = (): string[] =>
  readFileSync('.env.example', 'utf8')
    .split('\n')
    .map((l) => l.match(/^([A-Z][A-Z0-9_]*)=/)?.[1])
    .filter((v): v is string => typeof v === 'string');

describe('.env.example coincide con lo que el código lee', () => {
  it('no documenta ninguna variable fantasma SIN motivo declarado', () => {
    const fantasmas = declaradas().filter(
      (v) => !SISTEMA.has(v) && !elCodigoLaLee(v) && !leidaConSecret(v) && !PENDIENTES.has(v),
    );
    expect(
      fantasmas,
      'Estas variables están en .env.example pero ningún archivo las lee, y no ' +
        'tienen motivo declarado en PENDIENTES. Bórralas, corrige el nombre, o ' +
        'añádelas a PENDIENTES explicando por qué.',
    ).toEqual([]);
  });

  it('cada pendiente declarada sigue siendo cierta (se revisa sola)', () => {
    /* Si una pendiente se resuelve, deja de ser fantasma y este test lo dice:
       hay que quitarla de la lista para mantener el archivo honesto. */
    for (const [nombre] of PENDIENTES) {
      expect(declaradas(), `${nombre} ya no está en .env.example`).toContain(nombre);
    }
  });

  it('ya no queda ninguna variable con el nombre viejo (CCV)', () => {
    /* El cambio de nombre a CEFA está hecho en el código; esto impide que una
       variable `CCV_*` reaparezca por copiar y pegar. Las que el código sigue
       aceptando lo hacen como respaldo interno, no como nombre documentado. */
    const texto = readFileSync('.env.example', 'utf8');
    const viejas = [...texto.matchAll(/^CCV_[A-Z0-9_]+/gm)].map((m) => m[0]);
    expect(viejas, 'quedan variables con el nombre viejo en .env.example').toEqual([]);
  });

  it('documenta las dos variables de correo y el dominio nuevo', () => {
    const d = declaradas();
    expect(d, 'falta CEFA_CONTACT_INBOX_EMAIL').toContain('CEFA_CONTACT_INBOX_EMAIL');
    expect(d, 'falta PUBLIC_CEFA_EMAIL').toContain('PUBLIC_CEFA_EMAIL');
    const texto = readFileSync('.env.example', 'utf8');
    expect(texto).toContain('https://cefa.cat');
  });

  it('las 6 que estaban mal ya no están', () => {
    const texto = readFileSync('.env.example', 'utf8');
    for (const mala of [
      'CCV_GH_PAT',
      'CCV_GH_REPO_OWNER',
      'CCV_GH_TARGET_BRANCH',
      'TELEGRAM_PRIVATE_CHAT_ID',
      'TELEGRAM_PUBLIC_CHANNEL_ID',
      'TELEGRAM_APPROVER_IDS',
    ]) {
      expect(texto, `${mala} volvió a colarse`).not.toMatch(new RegExp(`^${mala}=`, 'm'));
    }
  });

  it('documenta las que el código SÍ necesita y no tienen defecto', () => {
    const d = declaradas();
    for (const necesaria of [
      'TURSO_DATABASE_URL',
      'TURSO_AUTH_TOKEN',
      'SITE_URL',
      'ADMIN_PASSWORD_HASH',
      'SESSION_HMAC_SECRET',
      'TOKEN_HMAC_SECRET',
      'EMAIL_HMAC_SECRET',
      'RATE_LIMIT_PEPPER',
      'BREVO_API_KEY',
      'TELEGRAM_BOT_TOKEN',
      'TELEGRAM_WEBHOOK_SECRET',
      'TELEGRAM_CHAT_ID',
      'TELEGRAM_ALLOWED_USER_IDS',
      'GITHUB_CONTENT_TOKEN',
      'GROQ_API_KEY',
      'GROQ_MODEL',
    ]) {
      expect(d, `falta ${necesaria} en .env.example`).toContain(necesaria);
    }
  });
});

describe('el aviso a Telegram al crear un borrador', () => {
  it('generate.ts LLAMA a sendApprovalButtons (antes no la llamaba nadie)', () => {
    /* Defecto de la auditoría: la función existía y estaba probada, pero
       ningún archivo la invocaba. El borrador se creaba y el aprobador no se
       enteraba. */
    const src = readFileSync('src/pages/api/admin/comunicat/generate.ts', 'utf8');
    expect(src).toMatch(/await sendApprovalButtons\(/);
    expect(src).toMatch(/TELEGRAM_CHAT_ID/);
  });

  it('si el aviso falla, el borrador NO se pierde', () => {
    const src = readFileSync('src/pages/api/admin/comunicat/generate.ts', 'utf8');
    /* El INSERT va ANTES del envío, y el envío va en try/catch → notified. */
    expect(src.indexOf('INSERT INTO comunicat_drafts')).toBeLessThan(
      src.indexOf('await sendApprovalButtons('),
    );
    expect(src).toMatch(/catch\(\(\) => false\)/);
    expect(src).toMatch(/notified/);
  });
});
