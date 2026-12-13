/**
 * loader.ts — arranca la capa de movimiento y el sonido SIN bloquear nada.
 *
 * GSAP (~45 KB gzip con sus plugins) no forma parte del JS inicial: se pide
 * cuando la página ya ha cargado y el navegador está libre. La primera pintura
 * y el contenido no lo esperan nunca (ver DESIGN.md § 10).
 */
const enAdmin = /\/admin(\/|$)/.test(location.pathname);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

function cuandoLibre(fn: () => void): void {
  const ir = (): void => {
    if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 1200 });
    else setTimeout(fn, 200);
  };
  if (document.readyState === 'complete') ir();
  else addEventListener('load', ir, { once: true });
}

if (!enAdmin) {
  cuandoLibre(() => {
    import('./sonido').then((m) => m.iniciarSonido()).catch(() => {});
    if (!quieto) {
      import('./movimiento').then((m) => m.iniciarMovimiento()).catch(() => {});
    }
  });
}
