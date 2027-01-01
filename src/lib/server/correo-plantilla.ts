/**
 * correo-plantilla.ts — la ÚNICA maqueta de los correos.
 *
 * Tablas y estilos en línea porque Gmail y Outlook ignoran casi todo lo demás.
 * Sin imágenes, sin fuentes externas y sin seguimiento.
 *
 * TODO el texto que entra es texto plano y se escapa aquí: quien llama no
 * escribe HTML.
 */
import { siteUrl } from './site-url';

/* Copia de los tokens de `tokens.css` (el correo no entiende `var()`).
   `correo-plantilla.test.ts` falla si dejan de coincidir. */
export const MAIL_PALETTE = {
  paper: '#F4F3EE',
  sunk: '#E9E8E1',
  ink: '#11110E',
  soft: '#3A3A34',
  muted: '#5F5E57',
  mark: '#FFD60A',
} as const;

const TITULAR = "'Archivo Narrow','Arial Narrow','Roboto Condensed',Arial,sans-serif";
const INTERFAZ = 'Arial,Helvetica,sans-serif';
const TEXTO = "Georgia,'Times New Roman',serif";

const PIE = {
  ca: 'La CEFA és una comissió informativa d’estudiants. No és un sindicat ni una organització política i no convoca vagues.',
  es: 'La CEFA es una comisión informativa de estudiantes. No es un sindicato ni una organización política y no convoca huelgas.',
} as const;

const COPIA = {
  ca: 'Si el botó no funciona, copia aquest enllaç al navegador:',
  es: 'Si el botón no funciona, copia este enlace en el navegador:',
} as const;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface Correo {
  readonly lang: 'ca' | 'es';
  readonly titulo: string;
  /** Lo que enseña la bandeja de entrada junto al asunto. */
  readonly resumen: string;
  readonly parrafos: readonly string[];
  /** Mensaje de otra persona, respetando sus saltos de línea. */
  readonly cita?: { readonly de: string; readonly texto: string };
  readonly boton?: {
    readonly texto: string;
    readonly url: string;
    /** Repite la dirección debajo, por si el botón no funciona. */
    readonly copiable?: boolean;
  };
  readonly nota?: string;
  readonly baja?: { readonly texto: string; readonly url: string };
}

/*
 * MODO OSCURO. Gmail en el móvil invierte el texto oscuro aunque el fondo sea
 * de color: tinta sobre amarillo acababa en blanco sobre amarillo. Por eso la
 * cabecera y el botón son tinta con amarillo, que se ven igual en los dos
 * modos. No poner texto oscuro sobre un fondo de color.
 */
export function plantillaCorreo(c: Correo): string {
  const p = MAIL_PALETTE;
  const e = escapeHtml;
  const web = siteUrl() ?? 'https://www.cefa.cat';

  const parrafo = (t: string): string =>
    `<p style="margin:0 0 16px;font-family:${TEXTO};font-size:17px;line-height:1.55;color:${p.soft}">${e(t).replace(/\n/g, '<br>')}</p>`;

  const cita = c.cita
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px">
<tr><td bgcolor="${p.sunk}" style="background-color:${p.sunk};border-left:6px solid ${p.mark};padding:16px 20px">
<p style="margin:0 0 10px;font-family:${INTERFAZ};font-size:13px;font-weight:bold;color:${p.muted};word-break:break-word">${e(c.cita.de)}</p>
<p style="margin:0;font-family:${TEXTO};font-size:17px;line-height:1.55;color:${p.ink};white-space:pre-wrap;word-break:break-word">${e(c.cita.texto).replace(/\r?\n/g, '<br>')}</p>
</td></tr></table>`
    : '';

  const boton = c.boton
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px">
<tr><td bgcolor="${p.ink}" style="background-color:${p.ink};border:2px solid ${p.mark}">
<a href="${e(c.boton.url)}" style="display:inline-block;padding:16px 28px;font-family:${INTERFAZ};font-size:16px;font-weight:bold;color:${p.mark};text-decoration:none">${e(c.boton.texto)} &rarr;</a>
</td></tr></table>${
        c.boton.copiable
          ? `<p style="margin:0 0 16px;font-family:${INTERFAZ};font-size:12px;line-height:1.5;color:${p.muted}">${COPIA[c.lang]}<br><a href="${e(c.boton.url)}" style="color:${p.muted};word-break:break-all">${e(c.boton.url)}</a></p>`
          : ''
      }`
    : '';

  const nota = c.nota
    ? `<p style="margin:0;border-top:1px solid ${p.ink};padding-top:16px;font-family:${INTERFAZ};font-size:13px;line-height:1.5;color:${p.muted}">${e(c.nota)}</p>`
    : '';

  const baja = c.baja
    ? ` &nbsp;·&nbsp; <a href="${e(c.baja.url)}" style="color:${p.paper}">${e(c.baja.texto)}</a>`
    : '';

  return `<!doctype html>
<html lang="${c.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${e(c.titulo)}</title>
</head>
<body style="margin:0;padding:0;background-color:${p.sunk}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${e(c.resumen)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${p.sunk}" style="background-color:${p.sunk}">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;border:2px solid ${p.ink};background-color:${p.paper}">
<tr><td bgcolor="${p.ink}" style="background-color:${p.ink};border-bottom:6px solid ${p.mark};padding:20px 28px">
<div style="font-family:${TITULAR};font-size:44px;font-weight:900;line-height:1;letter-spacing:-1px;color:${p.mark}">CEFA</div>
<div style="margin-top:4px;font-family:${INTERFAZ};font-size:13px;font-weight:bold;color:${p.paper}">Comissió d’Estudiants FEDAC Amílcar</div>
</td></tr>
<tr><td bgcolor="${p.paper}" style="background-color:${p.paper};padding:32px 28px">
<h1 style="margin:0 0 20px;font-family:${TITULAR};font-size:32px;font-weight:900;line-height:1.08;color:${p.ink};word-break:break-word">${e(c.titulo)}</h1>
${c.parrafos.map(parrafo).join('\n')}
${cita}
${boton}
${nota}
</td></tr>
<tr><td bgcolor="${p.ink}" style="background-color:${p.ink};padding:20px 28px;font-family:${INTERFAZ};font-size:12px;line-height:1.6;color:${p.paper}">
<p style="margin:0 0 8px">${PIE[c.lang]}</p>
<p style="margin:0"><a href="${e(web)}" style="color:${p.mark};font-weight:bold">cefa.cat</a>${baja}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
