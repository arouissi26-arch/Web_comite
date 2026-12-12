/**
 * lib/forms/http.ts — la pieza que faltaba entre los formularios y el backend.
 *
 * QUÉ PROBLEMA RESUELVE
 * Los formularios del sitio (suscripción, contacto y chat) estaban conectados a
 * SERVICIOS SIMULADOS. El backend entero —`/api/subscribe`, `/api/contact`,
 * `/api/chat`— estaba programado, probado y sin usar. La web se veía bien y no
 * enviaba nada: nadie se suscribía, nadie escribía, y el chat contestaba con
 * respuestas pregrabadas.
 *
 * POR QUÉ ASÍ
 *   · `fetch` con `credentials: 'omit'`: ninguna cookie viaja a la API.
 *   · `AbortSignal.timeout`: una petición colgada no deja el botón «enviando»
 *     para siempre.
 *   · NO se lanza una excepción por un 400: un formulario con un campo mal
 *     rellenado es un caso normal, no un fallo. El resultado es un valor y el
 *     formulario decide qué pintar.
 *
 * LO QUE ESTE ARCHIVO NO HACE
 * No valida en cliente. La validación de verdad está en el servidor (zod); la
 * del navegador solo sirve para no molestar con un viaje de red inútil.
 */

/** Resultado uniforme de una llamada a la API. */
export type ApiResult<T> =
  | { readonly ok: true; readonly data: T }
  | {
      readonly ok: false;
      readonly status: number;
      readonly code: string;
      readonly fields?: Record<string, string>;
    };

const DEFAULT_TIMEOUT_MS = 12_000;

/**
 * POST JSON a la API del propio sitio.
 *
 * Entrada: ruta relativa (`/api/subscribe`) y el cuerpo.
 * Salida: SIEMPRE un valor, nunca una excepción. Un fallo de red llega como
 * `{ ok: false, status: 0, code: 'network' }`.
 */
export async function postJson<T>(
  path: string,
  body: unknown,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      /* Sin cookies: estos endpoints no usan sesión. */
      credentials: 'omit',
      /* `no-store`: la respuesta depende del cuerpo, no se cachea. */
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    /* Red caída, DNS, timeout del navegador, CORS. */
    return { ok: false, status: 0, code: 'network' };
  }

  /* `null` significa «el cuerpo no era JSON»; el valor inicial del `let`
     anterior nunca llegaba a leerse. */
  const payload = await res.json().catch(() => undefined);
  if (payload === undefined) {
    /* 502 de la plataforma, HTML de error, cuerpo vacío. */
    return { ok: false, status: res.status, code: 'bad_response' };
  }

  const obj = (typeof payload === 'object' && payload !== null ? payload : {}) as Record<
    string,
    unknown
  >;

  if (res.ok && obj['ok'] === true) {
    return { ok: true, data: obj as T };
  }

  const code = typeof obj['code'] === 'string' ? obj['code'] : 'error';
  const rawFields = obj['fields'];
  const fields =
    typeof rawFields === 'object' && rawFields !== null
      ? (rawFields as Record<string, string>)
      : undefined;

  return { ok: false, status: res.status, code, fields };
}

/**
 * Traduce el código de error del servidor a una clave de traducción.
 *
 * El servidor NO manda texto para el usuario: manda un código. El texto lo pone
 * el diccionario del sitio, que es el único sitio donde vive el idioma. Así una
 * respuesta de error no se queda en catalán dentro de la página en castellano.
 */
export function errorKey(code: string): string {
  switch (code) {
    case 'captcha_failed':
      return 'captcha';
    case 'rate_limited':
      return 'rate';
    case 'service_unavailable':
      return 'unavailable';
    case 'invalid_input':
      return 'invalid';
    case 'network':
      return 'network';
    case 'bad_response':
      return 'unavailable';
    default:
      return 'generic';
  }
}
