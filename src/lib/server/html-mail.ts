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
import { escapeHtml, MAIL_PALETTE as P } from './correo-plantilla';

export type MailPageLang = 'ca' | 'es';

const T = {
  ca: {
    confirmTitle: 'Confirma la subscripció',
    confirmIntro: 'Has demanat rebre avisos de la CEFA. Prem el botó per confirmar-ho.',
    confirmButton: 'Confirmar',
    back: 'Tornar a la web',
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
    back: 'Volver a la web',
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

const TITULAR = "'Arial Narrow','Roboto Condensed',Arial,sans-serif";

const STYLE = `
:root{color-scheme:light}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:1.5rem .75rem;
     font-family:Georgia,'Times New Roman',serif;line-height:1.55;color:${P.ink};background:${P.sunk}}
main{width:100%;max-width:34rem;background:${P.paper};border:2px solid ${P.ink}}
header{background:${P.mark};border-bottom:2px solid ${P.ink};padding:1.25rem 1.75rem;
       font-family:${TITULAR};font-size:2.75rem;font-weight:900;line-height:1}
.cuerpo{padding:2rem 1.75rem}
h1{font-family:${TITULAR};font-size:2rem;font-weight:900;line-height:1.08;margin:0 0 1rem}
p{margin:0 0 1rem}
form{margin:1.5rem 0}
button{font:bold 1rem Arial,Helvetica,sans-serif;background:${P.ink};color:${P.paper};border:2px solid ${P.ink};
       min-height:3rem;padding:.75rem 1.75rem;cursor:pointer}
button:hover{background:${P.soft}}
button:focus-visible,a:focus-visible{outline:3px solid ${P.ink};outline-offset:3px}
.small{font-family:Arial,Helvetica,sans-serif;font-size:.8rem;color:${P.muted};
       border-top:1px solid ${P.ink};padding-top:1rem;margin:1.5rem 0 0}
a{color:${P.ink}}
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
  const title = input.state === 'done' ? t.done : isConfirm ? t.confirmTitle : t.unsubTitle;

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
<main>
<header>CEFA</header>
<div class="cuerpo">
<h1>${escapeHtml(title)}</h1>
${input.state === undefined ? `<p>${isConfirm ? t.confirmIntro : t.unsubIntro}</p>` : ''}
${body}
<p><a href="/${input.lang}/">${t.back}</a></p>
<p class="small">${t.note}</p>
</div>
</main>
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
