/**
 * lib/site.ts — Configuración del sitio.
 *
 * NADA de datos reales en este archivo. Los contenidos (huelgas, comunicados)
 * viven en `src/content/` con validación zod. Aquí sólo hay ajustes de
 * despliegue, y cada uno tiene un valor por defecto SEGURO.
 *
 * VARIABLES DE ENTORNO (todas opcionales; el sitio funciona sin ellas)
 *   PUBLIC_CEFA_EMAIL       Correo genérico de la comisión. Si falta, la web
 *                           muestra el aviso de «pendent de configurar» en vez
 *                           de inventar una dirección que nadie leería.
 *   PUBLIC_SHOW_MEMBERS     "true" publica la lista de miembros. Por defecto NO:
 *                           son menores y hace falta autorización.
 *   DEMO_CONTENT            "1" rellena una web VACÍA con los ejemplos marcados (solo para
 *                           demos). Por defecto NO: en producción, sin contenido real la
 *                           web dice «0 vagues», no inventa una convocatoria.
 *   ALLOW_EXAMPLES          "1" permite publicar datos marcados example:true.
 *   PUBLIC_SIMULATE_STATE   Estado forzado del hero (sólo dev/preview).
 */

/** Lee un booleano de entorno con valor por defecto seguro. */
function envFlag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value === '1' || value.toLowerCase() === 'true';
}

export const IS_PROD = import.meta.env.PROD;

/*
 * ORIGEN PÚBLICO DEL SITIO.
 *
 * Por defecto es el dominio de ejemplo del contrato (el sitio no está
 * publicado todavía en un dominio propio). Con `PUBLIC_SITE_URL` se puede
 * construir para cualquier destino —una demo en GitHub Pages, por ejemplo—
 * sin tocar el código y sin que el dominio de ejemplo se cuele en canonical,
 * hreflang, OG ni sitemap.
 *
 * Se normaliza sin barra final para poder concatenar rutas siempre igual.
 */
export const SITE_URL = (import.meta.env.PUBLIC_SITE_URL as string | undefined)?.replace(
  /\/+$/,
  '',
);

/*
 * IDENTIDAD DEL SITIO. Fuente única: si hay que cambiar el nombre, se cambia
 * aquí y no en veinte archivos.
 *
 * CEFA = Comissió d'Estudiants FEDAC Amílcar. Son las siglas del centro
 * (FEDAC Amílcar), pero el nombre completo de la comisión las desambigua: la
 * comisión no es el colegio.
 */
export const SITE = {
  name: "Comissió d'Estudiants FEDAC Amílcar",
  nameEs: 'Comisión de Estudiantes FEDAC Amílcar',
  shortName: 'CEFA',
  institute: 'FEDAC Amílcar',
  url: SITE_URL ?? 'https://cefa.cat',
  repo: 'https://github.com/arouissi26-arch/Web_comite',
} as const;

/**
 * Correo genérico. NO se inventa: si no está configurado, los componentes
 * muestran un aviso explícito de pendiente. Un correo falso es peor que ninguno
 * porque alguien escribiría y nadie respondería.
 */
/*
 * La variable pasó de `PUBLIC_CCV_EMAIL` a `PUBLIC_CEFA_EMAIL`. Se leen las
 * dos, la nueva primero: un despliegue que ya tuviera la vieja sigue igual.
 *
 * Se lee en el BUILD (`import.meta.env`), así que cambiarla en Vercel obliga
 * a un Redeploy. Un correo inventado sería peor que ninguno: si no hay,
 * la web muestra «pendent de configurar» en vez de una dirección que nadie
 * leería.
 */
export const CONTACT_EMAIL =
  (import.meta.env.PUBLIC_CEFA_EMAIL as string | undefined) ||
  (import.meta.env.PUBLIC_CCV_EMAIL as string | undefined);

/**
 * Visibilidad de la lista de miembros. Por defecto OCULTA: son menores y sin
 * autorización no se publican ni nombres ni iniciales.
 */
export const SHOW_MEMBERS = envFlag(
  import.meta.env.PUBLIC_SHOW_MEMBERS as string | undefined,
  false,
);

/**
 * Rellenar una web sin contenido real con los ejemplos (marcados y noindex).
 * Apagado por defecto: una web pública no debe anunciar una huelga inventada,
 * ni siquiera con aviso. El diseño, las capturas y las demos lo encienden.
 */
export const DEMO_CONTENT = envFlag(import.meta.env.DEMO_CONTENT as string | undefined, false);

/** Permite datos de ejemplo en producción (sólo demos deliberadas). */
export const ALLOW_EXAMPLES = envFlag(import.meta.env.ALLOW_EXAMPLES as string | undefined, false);

/**
 * Simulación de estado para revisar los seis estados del cartel.
 * SÓLO en dev/preview: en producción se ignora aunque la variable exista.
 */
export const SIMULATE_STATE = IS_PROD
  ? null
  : ((import.meta.env.PUBLIC_SIMULATE_STATE as string | undefined) ?? null);

/**
 * Miembros. Formato obligatorio del contrato: «Nom I. — curs».
 * Sin fotos, sin redes personales.
 */
export const MEMBERS = [
  { name: 'Daniel M.', course: 'B1' },
  { name: 'Aina P.', course: 'B2' },
  { name: 'Ivan R.', course: '4t ESO' },
  { name: 'Laia S.', course: '1r Batx.' },
  { name: 'Nicolás T.', course: '2n Batx.' },
  { name: 'Ona V.', course: '3r ESO' },
] as const;

/** Fecha de la última revisión global del contenido legal / de sistema. */
export const LAST_REVIEW = '2026-12-07';
