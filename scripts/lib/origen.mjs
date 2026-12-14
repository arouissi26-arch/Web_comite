/**
 * scripts/lib/origen.mjs — el dominio público del sitio, una sola vez.
 *
 * Orden: `PUBLIC_SITE_URL` (lo que se pone a mano) → el dominio de producción
 * que Vercel da solo (`VERCEL_PROJECT_PRODUCTION_URL`) → el marcador de ejemplo.
 *
 * Por qué el segundo escalón: sin variable, canonical, hreflang y sitemap
 * apuntaban a `https://cefa.cat`, un dominio que no es nuestro. Google ve
 * entonces páginas «duplicadas de otro sitio» y puede ignorarlas.
 */
export function origenDelSitio(env = process.env, aviso = () => {}) {
  const probar = (valor) => {
    const crudo = (valor ?? '').trim();
    if (!crudo) return null;
    for (const candidato of [crudo, `https://${crudo.replace(/^\/+/, '')}`]) {
      try {
        const u = new URL(candidato);
        if (u.protocol === 'https:' || u.protocol === 'http:') return u.origin;
      } catch {
        /* se prueba la siguiente forma */
      }
    }
    return null;
  };
  const manual = probar(env.PUBLIC_SITE_URL);
  if (manual) return manual;
  const vercel = probar(env.VERCEL_PROJECT_PRODUCTION_URL);
  if (vercel) {
    aviso(
      `PUBLIC_SITE_URL no está definida: se usa el dominio de producción de Vercel (${vercel}).`,
    );
    return vercel;
  }
  aviso('PUBLIC_SITE_URL no está definida: se usa https://cefa.cat (dominio de ejemplo).');
  return 'https://cefa.cat';
}
