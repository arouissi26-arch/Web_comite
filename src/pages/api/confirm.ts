/**
 * /api/confirm — confirmación de alta resistente a escáneres de correo.
 *
 * GET:  PINTA el formulario. CERO cambios en la base de datos. Es la parte que
 *       hace que Outlook Safe Links no pueda confirmar por su cuenta.
 * POST: confirma de verdad. Un solo uso, 48 h, transición atómica.
 */
import type { APIRoute } from 'astro';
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

async function readPostBody(request: Request): Promise<ParsedPost> {
  const contentType = request.headers.get('content-type') ?? '';
  try {
    if (contentType.includes('application/json')) {
      const body = (await request.json()) as Record<string, unknown>;
      return {
        ok: true,
        token: String(body['token'] ?? ''),
        lang: asLang(String(body['lang'] ?? 'ca')),
      };
    }
    const form = await request.formData();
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

  const outcome = await confirmSubscription(parsed.data.token, { db: getDb() });

  const done = outcome === 'confirmed' || outcome === 'already_confirmed';
  const state = done ? 'done' : outcome;

  return new Response(mailPage({ kind: 'confirm', lang: body.lang, token: '', state }), {
    status: done ? 200 : 410,
    headers: MAIL_PAGE_HEADERS,
  });
};
