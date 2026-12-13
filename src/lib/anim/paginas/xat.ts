/**
 * Xat — un documento que responde.
 *
 *  1. Cada mensaje nuevo que el script del chat añade al hilo sube desde
 *     abajo con un leve cambio de escala, anclado a su lado (el tuyo a la
 *     derecha, el de la IA a la izquierda). Solo `opacity` y `transform`: el
 *     hilo es `role="log"` con `aria-live`, y ni el texto ni el DOM se tocan,
 *     así que nada se vuelve a anunciar. Si el navegador no pinta (pestaña en
 *     segundo plano), un temporizador lo termina igual.
 *  2. El compositor dibuja su subrayado al enfocar el campo.
 *  3. Lo que queda por debajo (sugerencias, compositor, aviso, «sobre el
 *     xat») entra escalonado; al abrir «sobre el xat», su texto sube.
 *  El bloque de transparencia está siempre arriba y quieto: es lo primero
 *  que hay que leer.
 */
import { gsap } from 'gsap';
import { type ContextoMovimiento, LIMPIAR, cascada, subrayar, todos } from './comun';

function llegar(msg: HTMLElement, ctx: ContextoMovimiento): void {
  const tuyo = msg.classList.contains('msg--you');
  const limpiar = (): void => void gsap.set(msg, { clearProps: LIMPIAR });
  const t = gsap.fromTo(
    msg,
    { opacity: 0, y: 20, scale: 0.97, transformOrigin: tuyo ? '100% 100%' : '0% 100%' },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.5,
      ease: ctx.salida,
      clearProps: LIMPIAR,
      onInterrupt: limpiar,
    },
  );
  setTimeout(() => {
    if (t.progress() < 1) t.progress(1);
  }, 1500);
}

export function xat(ctx: ContextoMovimiento): void {
  const raiz = document.querySelector<HTMLElement>('[data-anim="xat"]');
  if (!raiz) return;

  /* 1 · Mensajes nuevos: solo los que se añaden a partir de ahora. */
  const hilo = raiz.querySelector<HTMLElement>('[data-thread]');
  if (hilo) {
    new MutationObserver((cambios) => {
      for (const c of cambios) {
        for (const n of c.addedNodes) {
          if (n instanceof HTMLElement && n.classList.contains('msg')) llegar(n, ctx);
        }
      }
    }).observe(hilo, { childList: true });
  }

  /* 2 · Subrayado del compositor */
  const campo = raiz.querySelector<HTMLElement>('[data-chat-input]');
  if (campo) subrayar(campo, ctx);

  /* 3 · Lo que está por debajo, y el desplegable */
  cascada(ctx, todos('.suggest, .composer, .chat-page__disc, details.about', raiz), 'xat', {
    y: 22,
  });
  const sobre = raiz.querySelector<HTMLDetailsElement>('details.about');
  const cuerpo = sobre?.querySelector<HTMLElement>('.about__body');
  if (sobre && cuerpo) {
    sobre.addEventListener('toggle', () => {
      if (!sobre.open) return;
      gsap.fromTo(
        cuerpo,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.45, ease: ctx.salida, clearProps: LIMPIAR },
      );
    });
  }
}
