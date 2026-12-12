/**
 * lib/server/site-url.ts — cuál es la dirección pública de ESTA web.
 *
 * POR QUÉ HACE FALTA UNA FUNCIÓN
 * La dirección aparece en cuatro sitios que tienen que coincidir EXACTAMENTE:
 *   1. El `Origin` que manda el navegador en cada formulario del panel.
 *   2. El enlace del magic link que se manda por correo.
 *   3. El enlace de baja que se manda en cada correo.
 *   4. El canonical / sitemap / hreflang (eso lo resuelve Astro en el build).
 *
 * Si uno usa `https://web-comite.vercel.app` y otro usa `https://web-comite-
 * arouissi.vercel.app`, el navegador manda un Origin y el servidor espera otro:
 * TODOS los formularios del panel devuelven 403. Y el error no dice por qué.
 *
 * UN SOLO VALOR, TRES FUENTES, EN ESTE ORDEN
 *   · `SITE_URL`: lo que el administrador ha configurado. Manda.
 *   · `PUBLIC_SITE_URL`: el mismo valor expuesto al navegador. Se acepta como
 *     respaldo para no obligar a repetir la variable.
 *   · La URL real de Vercel (`VERCEL_URL`), que Vercel pone sola en cada
 *     despliegue. Sirve para que el panel funcione ANTES de configurar nada.
 *
 * EL VALOR SE NORMALIZA
 * `PUBLIC_SITE_URL=web-comite.vercel.app` (sin `https://`) o vacía rompía el
 * build con «Invalid URL» y además dejaba los enlaces sin dominio. Aquí se
 * devuelve siempre `https://…` sin barra final, o `null` si no hay nada
 * usable. Nunca se inventa un dominio que no existe.
 */

/** ¿Es una URL `http(s)` completa y usable? */
function usable(value: string | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    /* Sin barra final: los enlaces se construyen concatenando. */
    return `${url.origin}${url.pathname.replace(/\/+$/, '')}`.replace(/\/+$/, '');
  } catch {
    /* No es una URL. Se podría intentar «https://» + valor, pero un dominio
       inventado es peor que ninguno: un enlace roto que nadie mira. */
    return null;
  }
}

/** Origen público del sitio, sin barra final. `null` si no hay ninguno válido. */
export function siteUrl(): string | null {
  return (
    usable(process.env['SITE_URL']) ??
    usable(process.env['PUBLIC_SITE_URL']) ??
    usable(process.env['VERCEL_URL'] ? `https://${process.env['VERCEL_URL']}` : undefined)
  );
}

/**
 * Origen que el navegador va a mandar en `Origin`.
 *
 * Es lo que `originAllowed()` compara. Si devuelve `null`, NO se puede
 * comprobar el origen y las rutas que escriben deben fallar cerrado.
 */
export function expectedOrigin(): string | null {
  return siteUrl();
}

/**
 * Construye una URL absoluta a partir de una ruta.
 *
 * Sin sitio configurado devuelve `null`: quien lo use DEBE abortar con un
 * error claro en vez de mandar un enlace a `ccv.example.org` que no lleva a
 * ninguna parte.
 */
export function absoluteUrl(path: string): string | null {
  const base = siteUrl();
  if (!base) return null;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
