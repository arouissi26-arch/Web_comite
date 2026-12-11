/**
 * /api/unsubscribe — baja humana y RFC 8058 (one-click).
 *
 * GET:  pantalla inocua con formulario. NO muta (un escáner no da de baja a
 *       nadie sin querer).
 * POST: dos formatos.
 *        · Humano: formulario con el token.
 *        · RFC 8058: `List-Unsubscribe=One-Click` con el token en la query y
 *          cuerpo `application/x-www-form-urlencoded` o `multipart/form-data`.
 *          Sin login, sin cookies, sin Turnstile, sin CSRF: el cliente de
 *          correo no puede hacer nada de eso. El token ES la autorización.
 *
 * RESPUESTA: 200 directo, sin redirecciones. Un 3xx lo siguen los clientes de
 * correo y acaba en páginas inesperadas.
 */
import type { APIRoute } from 'astro';
import { unsubscribeByToken } from '../../lib/server/subscriptions';
import { getDb } from '../../lib/server/db';
import { unsubTokenHash } from '../../lib/server/crypto';
import { MAIL_PAGE_HEADERS, mailPage, type MailPageLang } from '../../lib/server/html-mail';

export const prerender = false;

const asLang = (value: string | null | undefined): MailPageLang => (value === 'es' ? 'es' : 'ca');
const TOKEN_RE = /^[A-Za-z0-9_-]{20,200}$/;

/** ¿Es una petición one-click de RFC 8058? */
function isOneClick(form: FormData | null, body: string): boolean {
  if (form?.get('List-Unsubscribe') === 'One-Click') return true;
  return /(?:^|&)List-Unsubscribe=One-Click(?:&|$)/.test(body);
}

export const GET: APIRoute = ({ url }) => {
  const token = url.searchParams.get('token') ?? '';
  const lang = asLang(url.searchParams.get('lang'));

  if (!TOKEN_RE.test(token)) {
    return new Response(mailPage({ kind: 'unsubscribe', lang, token: '', state: 'invalid' }), {
      status: 400,
      headers: MAIL_PAGE_HEADERS,
    });
  }

  /* CERO mutaciones aquí. */
  return new Response(mailPage({ kind: 'unsubscribe', lang, token, state: 'ok' }), {
    status: 200,
    headers: MAIL_PAGE_HEADERS,
  });
};

export const POST: APIRoute = async ({ request, url }) => {
  const contentType = request.headers.get('content-type') ?? '';
  let token = url.searchParams.get('token') ?? '';
  let lang = asLang(url.searchParams.get('lang'));
  let form: FormData | null = null;
  let rawBody = '';

  try {
    if (contentType.includes('application/json')) {
      const body = (await request.json()) as Record<string, unknown>;
      token = token || String(body['token'] ?? '');
      lang = asLang(String(body['lang'] ?? lang));
    } else {
      rawBody = await request.text();
      /* Reconstruir FormData desde el texto para leer multipart y urlencoded. */
      const rebuild = new FormData();
      if (contentType.includes('application/x-www-form-urlencoded')) {
        for (const [k, v] of new URLSearchParams(rawBody)) rebuild.append(k, v);
      } else if (contentType.includes('multipart/form-data')) {
        /* multipart: se pide a Request que lo parsee (el cuerpo ya se leyó). */
        const reRequest = new Request(request.url, {
          method: 'POST',
          headers: { 'content-type': contentType },
          body: rawBody,
        });
        form = await reRequest.formData();
      }
      form ??= rebuild;
      if (form) {
        token = token || String(form.get('token') ?? '');
        const formLang = form.get('lang');
        if (formLang) lang = asLang(String(formLang));
      }
    }
  } catch {
    form = null;
  }

  /* One-click: se responde 200 sin cuerpo HTML aunque el token falle. */
  const oneClick = isOneClick(form, rawBody);

  if (!TOKEN_RE.test(token)) {
    if (oneClick)
      return new Response(null, { status: 200, headers: { 'cache-control': 'no-store' } });
    return new Response(mailPage({ kind: 'unsubscribe', lang, token: '', state: 'invalid' }), {
      status: 400,
      headers: MAIL_PAGE_HEADERS,
    });
  }

  /* Validación de forma del token antes de tocar la base. */
  void unsubTokenHash(token);

  const outcome = await unsubscribeByToken(token, { db: getDb() });

  if (oneClick) {
    /* RFC 8058 espera un 200 escueto. */
    return new Response(null, {
      status: 200,
      headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
    });
  }

  const state =
    outcome === 'invalid' ? 'invalid' : outcome === 'already_absent' ? 'already' : 'done';
  return new Response(mailPage({ kind: 'unsubscribe', lang, token: '', state }), {
    status: 200,
    headers: MAIL_PAGE_HEADERS,
  });
};
