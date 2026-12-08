/**
 * ROBOTS — generado en el build, no copiado de `public/`.
 *
 * Por qué: `Sitemap:` tiene que ser una URL absoluta y el dominio cambia con
 * el despliegue (marcador en local, `arouissi26-arch.github.io/Web_comite/`
 * en GitHub Pages). Un archivo estático en `public/` obliga a repetir el
 * dominio a mano y se queda desactualizado a la primera mudanza.
 */
import type { APIRoute } from "astro";
import { SITE } from "@/config/site";

export const prerender = true;

export const GET: APIRoute = () => {
  const body = `# Comissió de Comunicació de Vagues
# Las páginas internas de validación no se indexan.
User-agent: *
Allow: /
Disallow: /ca/_sistema/
Disallow: /es/_sistema/
# La simulación de estados no existe en producción, pero por si acaso:
Disallow: /ca/simulacio/

Sitemap: ${SITE.url}${import.meta.env.BASE_URL}sitemap.xml
`;
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
