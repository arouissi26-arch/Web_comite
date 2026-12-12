/**
 * src/lib/server/html-mail.ts — páginas HTML mínimas para confirmar y darse de baja.
 *
 * POR QUÉ HTML Y NO JSON
 * Los enlaces llegan desde un correo y se abren en un navegador. Necesitan una
 * página legible, bilingüe y con un formulario.
 *
 * POR QUÉ UN FORMULARIO Y NO UN GET QUE CONFIRMA
 * Los escáneres de seguridad del correo (Outlook Safe Links, Proofpoint…)
 * ABREN los enlaces automáticamente. Si confirmar fuera un GET, cualquier
 * escáner confirmaría la suscripción sin que la persona la haya visto. El GET
 * solo PINTA; el POST confirma.
 *
 * REGLAS DE ESTAS PÁGINAS
 *  · Sin recursos externos (ni fuentes, ni imágenes, ni CSS de CDN).
 *  · Sin JS.
 *  · Token escapado.
 *  · Autocomplete off para que el navegador no lo guarde.
 */
import { escapeHtml } from './email';

export type MailPageLang = 'ca' | 'es';

const T = {
  ca: {
    confirmTitle: 'Confirma la subscripció',
    confirmIntro: 'Has demanat rebre avisos de la CEFA. Prem el botó per confirmar-ho.',
    confirmButton: 'Confirmar',
    unsubTitle: 'Donar-se de baixa',
    unsubIntro: 'Deixaràs de rebre avisos de la CEFA.',
    unsubButton: 'Donar-me de baixa',
    done: 'Fet',
    expired: 'Aquest enllaç ha caducat o ja s’ha utilitzat.',
    invalid: 'Aquest enllaç no és vàlid.',
    already: 'Ja estaves donat de baixa.',
    unsubscribed: 'T’has donat de baixa. No rebràs més avisos.',
    confirmed: 'Subscripció confirmada. Gràcies.',
    note: 'La CEFA és una comissió informativa d’estudiants. No és un sindicat ni una organització política i no convoca vagues.',
  },
  es: {
    confirmTitle: 'Confirma la suscripción',
    confirmIntro: 'Has pedido recibir avisos de la CEFA. Pulsa el botón para confirmarlo.',
    confirmButton: 'Confirmar',
    unsubTitle: 'Darse de baja',
    unsubIntro: 'Dejarás de recibir avisos de la CEFA.',
    unsubButton: 'Darme de baja',
    done: 'Hecho',
    expired: 'Este enlace ha caducado o ya se ha utilizado.',
    invalid: 'Este enlace no es válido.',
    already: 'Ya estabas dado de baja.',
    unsubscribed: 'Te has dado de baja. No recibirás más avisos.',
    confirmed: 'Suscripción confirmada. Gracias.',
    note: 'La CEFA es una comisión informativa de estudiantes. No es un sindicato ni una organización política y no convoca huelgas.',
  },
} as const;

const STYLE = `
:root{color-scheme:light}
body{font-family:Georgia,'Times New Roman',serif;line-height:1.55;color:#1a1a1a;background:#ffffff;
     max-width:34rem;margin:3rem auto;padding:0 1.25rem}
h1{font-size:1.5rem;line-height:1.2;margin:0 0 1rem}
p{margin:0 0 1rem}
form{margin:1.5rem 0}
button{font:inherit;background:#1a1a1a;color:#ffffff;border:0;padding:.7rem 1.2rem;cursor:pointer}
button:hover{background:#333}
.small{font-size:.85rem;color:#555}
a{color:#111}
`.trim();

export interface MailPageInput {
  readonly kind: 'confirm' | 'unsubscribe';
  readonly lang: MailPageLang;
  readonly token: string;
  /** `sig` solo en confirmación. */
  readonly sig?: string;
  readonly state?: 'ok' | 'expired' | 'invalid' | 'already' | 'done';
}

/** Página con formulario POST (no muta nada por sí sola). */
export function mailPage(input: MailPageInput): string {
  const t = T[input.lang];
  const isConfirm = input.kind === 'confirm';
  const title = isConfirm ? t.confirmTitle : t.unsubTitle;

  const stateBlocks: Record<NonNullable<MailPageInput['state']>, string> = {
    ok: `<form method="post" action="/api/${isConfirm ? 'confirm' : 'unsubscribe'}" autocomplete="off">
      <input type="hidden" name="token" value="${escapeHtml(input.token)}">
      ${input.sig ? `<input type="hidden" name="sig" value="${escapeHtml(input.sig)}">` : ''}
      <input type="hidden" name="lang" value="${input.lang}">
      <button type="submit">${isConfirm ? t.confirmButton : t.unsubButton}</button>
    </form>`,
    expired: `<p>${t.expired}</p>`,
    invalid: `<p>${t.invalid}</p>`,
    already: `<p>${t.already}</p>`,
    done: `<p>${isConfirm ? t.confirmed : t.unsubscribed}</p>`,
  };

  const body = stateBlocks[input.state ?? 'ok'];

  return `<!doctype html>
<html lang="${input.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${escapeHtml(title)} — CEFA</title>
<style>${STYLE}</style>
</head>
<body>
<h1>${escapeHtml(title)}</h1>
${input.state === undefined ? `<p>${isConfirm ? t.confirmIntro : t.unsubIntro}</p>` : ''}
${body}
<p class="small">${t.note}</p>
</body>
</html>`;
}

/** Cabeceras obligatorias de estas páginas: privacidad y sin caché. */
export const MAIL_PAGE_HEADERS: Readonly<Record<string, string>> = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store, max-age=0',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
};
