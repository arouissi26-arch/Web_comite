/**
 * loader.ts — arranca la capa de movimiento y el sonido SIN bloquear nada.
 *
 * GSAP (~45 KB gzip con sus plugins) no forma parte del JS inicial: se pide
 * cuando la página ya ha cargado y el navegador está libre. La primera pintura
 * y el contenido no lo esperan nunca (ver DESIGN.md § 10).
 *
 * No se pide en el panel, con movimiento reducido ni con «ahorro de datos»
 * (`Save-Data`): la página no lo necesita para estar completa.
 */
const enAdmin = /\/admin(\/|$)/.test(location.pathname);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ahorro =
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

function cuandoLibre(fn: () => void): void {
  const ir = (): void => {
    if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 1200 });
    else setTimeout(fn, 200);
  };
  if (document.readyState === 'complete') ir();
  else addEventListener('load', ir, { once: true });
}

if (enAdmin) {
  /* Sin módulo de sonido, su interruptor (que espera invisible) sobra. */
  for (const b of document.querySelectorAll<HTMLElement>('[data-sound-toggle]')) b.hidden = true;
} else {
  /* La oferta de vídeo no espera al tiempo libre: tapa la portada y debe ir ya. */
  import('./intro').then((m) => m.iniciarIntro()).catch(() => {});
  cuandoLibre(() => {
    import('./sonido').then((m) => m.iniciarSonido()).catch(() => {});
    if (!quieto && !ahorro) {
      import('./movimiento').then((m) => m.iniciarMovimiento()).catch(() => {});
    }
  });
}
