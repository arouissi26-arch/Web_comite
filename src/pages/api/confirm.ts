/**
 * /api/confirm — confirmación de alta resistente a escáneres de correo.
 *
 * GET:  PINTA el formulario. CERO cambios en la base de datos. Es la parte que
 *       hace que Outlook Safe Links no pueda confirmar por su cuenta.
 * POST: confirma de verdad. Un solo uso, 48 h, transición atómica.
 */
import type { APIRoute } from 'astro';
import { avisarAltaConfirmada } from '../../lib/server/aviso-alta';
import { confirmSubscription } from '../../lib/server/subscriptions';
import { getDb } from '../../lib/server/db';
import { confirmInput } from '../../lib/server/schemas';
import { MAIL_PAGE_HEADERS, mailPage, type MailPageLang } from '../../lib/server/html-mail';

export const prerender = false;

const asLang = (value: string | null): MailPageLang => (value === 'es' ? 'es' : 'ca');

export const GET: APIRoute = ({ url }) => {
  const token = url.searchParams.get('token') ?? '';
  const sig = url.searchParams.get('sig') ?? '';
  const lang = asLang(url.searchParams.get('lang'));

  /* Token con forma rara: se muestra la página de error, sin tocar la base. */
  const parsed = confirmInput.safeParse({ token });
  if (!parsed.success) {
    return new Response(mailPage({ kind: 'confirm', lang, token: '', state: 'invalid' }), {
      status: 400,
      headers: MAIL_PAGE_HEADERS,
    });
  }

  return new Response(mailPage({ kind: 'confirm', lang, token, sig, state: 'ok' }), {
    status: 200,
    headers: MAIL_PAGE_HEADERS,
  });
};

/** Lee `token` y `lang` del cuerpo, sea JSON o formulario. */
type ParsedPost =
  | { readonly ok: true; readonly token: string; readonly lang: MailPageLang }
  | { readonly ok: false };

/**
 * El cuerpo solo lleva un token de 43 caracteres y un idioma: 2 KB sobran.
 *
 * El límite se comprueba ANTES de interpretar nada. Sin él, `request.json()` y
 * `formData()` cargan el cuerpo entero en memoria, y este endpoint no pide
 * sesión: un POST de 100 MB agotaría la función.
 *
 * Se comprueban las DOS cosas: `content-length` (rápido, pero lo controla el
 * cliente) y el tamaño real del texto (por si miente o usa chunked).
 *
 * Auditoría del Mensaje 3: este endpoint no tenía límite. Es un defecto real.
 */
const MAX_BODY_BYTES = 2 * 1024;

async function readPostBody(request: Request): Promise<ParsedPost> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return { ok: false };

  const contentType = request.headers.get('content-type') ?? '';

  try {
    if (contentType.includes('application/json')) {
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) return { ok: false };
      const body = JSON.parse(text) as Record<string, unknown>;
      return {
        ok: true,
        token: String(body['token'] ?? ''),
        lang: asLang(String(body['lang'] ?? 'ca')),
      };
    }

    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return { ok: false };
    /*
     * El formulario se parsea DEL TEXTO YA LIMITADO. `request.formData()`
     * volvería a leer el stream sin que se hubiera comprobado el tamaño.
     * Los formularios de esta ruta son `application/x-www-form-urlencoded`
     * (un <form> HTML normal), así que URLSearchParams es exacto.
     */
    const form = new URLSearchParams(text);
    return {
      ok: true,
      token: String(form.get('token') ?? ''),
      lang: asLang(String(form.get('lang') ?? 'ca')),
    };
  } catch {
    /* Cuerpo ilegible: no hay nada que leer, ni token ni idioma válidos. */
    return { ok: false };
  }
}

/** Página de error con el idioma por defecto, sin datos del cuerpo. */
const invalidPage = (): Response =>
  new Response(mailPage({ kind: 'confirm', lang: 'ca', token: '', state: 'invalid' }), {
    status: 400,
    headers: MAIL_PAGE_HEADERS,
  });

export const POST: APIRoute = async ({ request }) => {
  const body = await readPostBody(request);
  if (!body.ok) return invalidPage();

  const parsed = confirmInput.safeParse({ token: body.token });
  if (!parsed.success) {
    return new Response(
      mailPage({ kind: 'confirm', lang: body.lang, token: '', state: 'invalid' }),
      { status: 400, headers: MAIL_PAGE_HEADERS },
    );
  }

  const db = getDb();
  const outcome = await confirmSubscription(parsed.data.token, { db });
  /* Solo la primera vez: `already_confirmed` no vuelve a avisar. */
  if (outcome === 'confirmed') await avisarAltaConfirmada(db);

  const done = outcome === 'confirmed' || outcome === 'already_confirmed';
  const state = done ? 'done' : outcome;

  return new Response(mailPage({ kind: 'confirm', lang: body.lang, token: '', state }), {
    status: done ? 200 : 410,
    headers: MAIL_PAGE_HEADERS,
  });
};
