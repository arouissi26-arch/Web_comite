/**
 * csp.test.ts — la CSP tiene que permitir EXACTAMENTE lo que el sitio usa.
 *
 * DEFECTO QUE ESTO VIGILA (auditoría del Mensaje 3)
 * `vercel.json` declaraba `script-src 'self'` mientras 29 de las 31 páginas
 * llevan `<script type="module">` inline. En producción el navegador habría
 * bloqueado esos scripts: menú móvil y contador de urgencia muertos, con un
 * error solo visible en la consola. Nadie habría sabido por qué.
 *
 * Estos tests comprueban la RELACIÓN entre el HTML construido y la CSP
 * declarada. Si alguien añade un script inline y no regenera la CSP, falla.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const CSP = (): string => {
  const v = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
    headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
  };
  const global = v.headers.find((h) => h.source === '/(.*)');
  return global?.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
};

const hasBuild = existsSync('dist/ca');

describe('CSP declarada', () => {
  const csp = CSP();

  it('prohíbe el inline genérico (no hay unsafe-inline en script-src)', () => {
    const scriptSrc = csp.split(';').find((d) => d.trim().startsWith('script-src')) ?? '';
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    /* `style-src` sí lo lleva: es necesario y no ejecuta código. */
    expect(csp).toMatch(/style-src[^;]*'unsafe-inline'/);
  });

  it('bloquea objetos, frames y bases externas', () => {
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
  });

  it('permite EXACTAMENTE UN tercero: Cloudflare Turnstile', () => {
    /* Antes este test exigía CERO terceros. Al conectar Turnstile (el captcha
       del que dependen los 4 endpoints) hay que permitir su api.js, su iframe
       y su connect. Lo importante no es que sea cero: es que sea SOLO ese. */
    const scriptSrc = csp.split(';').find((d) => d.trim().startsWith('script-src')) ?? '';
    const terceros = [...scriptSrc.matchAll(/https?:\/\/[^\s']+/g)].map((m) => m[0]);
    expect(terceros).toEqual(['https://challenges.cloudflare.com']);
  });

  it('abre frame-src y connect-src solo para Turnstile', () => {
    const frameSrc = csp.split(';').find((d) => d.trim().startsWith('frame-src')) ?? '';
    const connectSrc = csp.split(';').find((d) => d.trim().startsWith('connect-src')) ?? '';
    expect(frameSrc).toContain('https://challenges.cloudflare.com');
    expect(connectSrc).toContain('https://challenges.cloudflare.com');
    expect(frameSrc.split('https://').length - 1).toBe(1);
    expect(connectSrc.split('https://').length - 1).toBe(1);
  });

  it('no usa comodines en ningún sitio', () => {
    expect(csp).not.toMatch(/\*/);
    expect(csp).not.toContain('unsafe-eval');
  });

  it('declara al menos un hash (si no, el menú móvil no funcionaría)', () => {
    expect(csp).toMatch(/'sha256-[A-Za-z0-9+/=]+'/);
  });
});

describe.skipIf(!hasBuild)('coherencia entre el HTML construido y la CSP', () => {
  /** Hashes de todos los scripts inline del build. */
  function inlineHashes(): Set<string> {
    const hashes = new Set<string>();
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (name.endsWith('.html')) {
          const html = readFileSync(full, 'utf8');
          /* Detección PROPIA, no la del generador: si los dos compartieran
             expresión, compartirían punto ciego (DESIGN § 16, n.º 14). Aquí se
             mira TODO <script> sin src y solo se perdonan los de datos. */
          for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
            const attrs = m[1] ?? '';
            if (/\bsrc\s*=/i.test(attrs)) continue;
            if (/\btype\s*=\s*"application\/(ld\+)?json"/i.test(attrs)) continue;
            const body = m[2] ?? '';
            hashes.add(`sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}`);
          }
        }
      }
    };
    walk('dist');
    return hashes;
  }

  it('todos los scripts inline del build están autorizados por hash', () => {
    const csp = CSP();
    const declarados = new Set([...csp.matchAll(/'(sha256-[^']+)'/g)].map((m) => m[1] ?? ''));
    const reales = inlineHashes();

    expect(reales.size).toBeGreaterThan(0);

    const sinAutorizar = [...reales].filter((h) => !declarados.has(h));
    expect(
      sinAutorizar,
      'Hay scripts inline en el HTML que la CSP bloquearía. Ejecuta `node scripts/csp-hashes.mjs`.',
    ).toEqual([]);
  });

  it('la CSP no declara hashes que ya no existen (CSP obsoleta)', () => {
    const csp = CSP();
    const declarados = new Set([...csp.matchAll(/'(sha256-[^']+)'/g)].map((m) => m[1] ?? ''));
    const reales = inlineHashes();

    const sobrantes = [...declarados].filter((h) => !reales.has(h));
    expect(sobrantes, 'La CSP autoriza hashes de un build anterior.').toEqual([]);
  });
});

describe('generador de hashes (scripts/csp-hashes.mjs)', () => {
  it('incluye los <script> clásicos, no solo los type="module"', async () => {
    const { inlineScripts } = (await import('../../../scripts/csp-hashes.mjs')) as {
      inlineScripts: (html: string) => string[];
    };
    const html =
      '<script>a()</script><script type="module">b()</script>' +
      '<script type="application/json">{"c":1}</script><script src="/x.js"></script>';
    expect(inlineScripts(html)).toEqual(['a()', 'b()']);
  });
});
