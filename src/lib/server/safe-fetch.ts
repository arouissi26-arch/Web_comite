/**
 * safe-fetch.ts — descargar una URL PÚBLICA sin abrir la red interna.
 *
 * ESTO ES UN SSRF GUARD, NO UN CORS GUARD
 * Una URL la elige una persona (un enlace del Sindicat). Si se descarga tal
 * cual, esa persona puede hacer que el servidor:
 *   · pida `http://169.254.169.254/` (metadatos de la nube) y lea credenciales,
 *   · pida `http://localhost:5432` o `http://10.0.0.5` y escanee la red interna,
 *   · pida `file:///etc/passwd`.
 *
 * QUÉ SE COMPRUEBA, Y EN QUÉ ORDEN
 *  1. El esquema es `https:`. Nunca `http:`, `file:`, `data:` ni `gopher:`.
 *  2. El host pasa una allowlist explícita. Sin allowlist no se descarga NADA.
 *  3. La IP resuelta no es privada, loopback, link-local ni multicast.
 *  4. Los redirects se siguen A MANO, comprobando la allowlist y la IP en
 *     cada salto. `redirect: 'follow'` delegaría la comprobación al cliente:
 *     un primer salto público podría acabar en 169.254.169.254.
 *  5. Límite de bytes y de tiempo. Una página de 2 GB no cabe en memoria.
 */
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

/** Tamaño máximo de una fuente. Un comunicado no pasa de unos pocos KB. */
export const MAX_SOURCE_BYTES = 512 * 1024;
export const FETCH_TIMEOUT_MS = 10_000;
export const MAX_REDIRECTS = 3;

export type SafeFetchResult =
  | {
      readonly ok: true;
      readonly text: string;
      readonly finalUrl: string;
      readonly contentType: string;
    }
  | {
      readonly ok: false;
      readonly reason:
        | 'not_https'
        | 'not_allowed'
        | 'private_address'
        | 'too_large'
        | 'timeout'
        | 'network'
        | 'bad_response'
        | 'redirect_limit';
    };

/** Rangos que NUNCA son una fuente pública. */
export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a = 0, b = 0] = ip.split('.').map(Number);
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true; // link-local / metadatos nube
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast + reservado
    return false;
  }

  if (isIP(ip) === 6) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1') return true;
    if (normalized === '::') return true;
    if (normalized.startsWith('fe80')) return true; // link-local
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA
    if (normalized.startsWith('ff')) return true; // multicast
    /* IPv4 mapeada: ::ffff:127.0.0.1 */
    const mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped?.[1]) return isPrivateAddress(mapped[1]);
    return false;
  }

  /* Ni IPv4 ni IPv6 válidos: no se acepta. */
  return true;
}

/** Dominios permitidos. Se configura; por defecto, vacío = nada. */
export function allowedHosts(): Set<string> {
  return new Set(
    (process.env['SOURCE_ALLOWED_HOSTS'] ?? '')
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean),
  );
}

async function hostIsSafe(hostname: string): Promise<boolean> {
  /* Un nombre que es directamente una IP se comprueba como IP. */
  if (isIP(hostname) !== 0) return !isPrivateAddress(hostname);

  try {
    const records = await lookup(hostname, { all: true });
    if (records.length === 0) return false;
    /* TODAS las direcciones deben ser públicas: un dominio puede resolver a
       una pública y a una interna a la vez (DNS rebinding). */
    return records.every((r) => !isPrivateAddress(r.address));
  } catch {
    return false;
  }
}

export interface SafeFetchOptions {
  readonly fetchImpl?: typeof fetch;
  readonly maxBytes?: number;
  readonly timeoutMs?: number;
  /** Lista fija del llamante, en vez de SOURCE_ALLOWED_HOSTS. */
  readonly hosts?: ReadonlySet<string>;
}

export async function safeFetchPublic(
  rawUrl: string,
  opts: SafeFetchOptions = {},
): Promise<SafeFetchResult> {
  const doFetch = opts.fetchImpl ?? fetch;
  const allowlist = opts.hosts ?? allowedHosts();
  if (allowlist.size === 0) return { ok: false, reason: 'not_allowed' };

  let current: URL;
  try {
    current = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'not_https' };
  }

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (current.protocol !== 'https:') return { ok: false, reason: 'not_https' };
    if (!allowlist.has(current.hostname.toLowerCase())) return { ok: false, reason: 'not_allowed' };
    if (!(await hostIsSafe(current.hostname))) return { ok: false, reason: 'private_address' };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? FETCH_TIMEOUT_MS);

    let res: Response;
    try {
      res = await doFetch(current.toString(), {
        /* `manual`: los redirects los sigue este bucle, comprobando cada salto.
           Con `follow`, un salto a una IP interna no pasaría por aquí. */
        redirect: 'manual',
        headers: {
          accept: 'text/html,application/rss+xml,text/plain;q=0.9',
          'user-agent': 'cefa-web/1.0 (+https://www.cefa.cat)',
        },
        signal: controller.signal,
      });
    } catch (error) {
      const aborted = error instanceof Error && error.name === 'AbortError';
      return { ok: false, reason: aborted ? 'timeout' : 'network' };
    } finally {
      clearTimeout(timer);
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) return { ok: false, reason: 'bad_response' };
      current = new URL(location, current);
      continue;
    }

    if (!res.ok) return { ok: false, reason: 'bad_response' };

    const contentType = res.headers.get('content-type') ?? '';
    /* Solo texto: un binario no es una fuente citables y descargarlo gasta
       memoria y ancho de banda sin aportar nada. */
    if (contentType && !/^text\/|application\/((xhtml|rss|atom)\+)?xml|json/i.test(contentType)) {
      return { ok: false, reason: 'bad_response' };
    }

    const declared = Number(res.headers.get('content-length') ?? '0');
    const max = opts.maxBytes ?? MAX_SOURCE_BYTES;
    if (declared > max) return { ok: false, reason: 'too_large' };

    /* Se lee por trozos: `res.text()` cargaría 2 GB antes de comprobar nada. */
    const reader = res.body?.getReader();
    if (!reader) return { ok: false, reason: 'bad_response' };

    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > max) {
        await reader.cancel();
        return { ok: false, reason: 'too_large' };
      }
      chunks.push(value);
    }

    const text = new TextDecoder('utf-8', { fatal: false }).decode(
      chunks.reduce((acc, c) => {
        const merged = new Uint8Array(acc.length + c.length);
        merged.set(acc);
        merged.set(c, acc.length);
        return merged;
      }, new Uint8Array()),
    );

    return { ok: true, text, finalUrl: current.toString(), contentType };
  }

  return { ok: false, reason: 'redirect_limit' };
}
