/**
 * Calendario — el libro de registro.
 *
 *  1. Cada grupo (Properes / Passades) dibuja su carril: la regla de 2 px que
 *     lo abre y el filete bajo su rótulo.
 *  2. En cada convocatoria que entra por abajo, el mes y el día de la semana
 *     pasan como una paleta de aeropuerto (ScrambleText que acaba en el texto
 *     exacto) y los datos llegan escalonados detrás de la fila.
 *     La fila y su número grande los mueve la capa común: aquí no se tocan.
 *  3. Al cambiar el filtro, el grupo que reaparece sube y redibuja su carril;
 *     el que se queda se recoloca con un asentamiento corto. Nada se queda a
 *     medias si se pulsa otro filtro mientras tanto.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  type ContextoMovimiento,
  LIMPIAR,
  barajar,
  dibujarAlEntrar,
  entrada,
  todos,
  trazo,
  type Trazo,
} from './comun';

export function calendario(ctx: ContextoMovimiento): void {
  const raiz = document.querySelector<HTMLElement>('[data-anim="calendari"]');
  if (!raiz) return;
  const grupos = todos('[data-cal-group]', raiz);

  /* 1 · Carriles */
  for (const g of grupos) {
    if (g.hidden) continue;
    const titulo = g.querySelector<HTMLElement>('.cal-group__title');
    dibujarAlEntrar(
      ctx,
      g,
      titulo
        ? [
            [g, 'top'],
            [titulo, 'bottom'],
          ]
        : [[g, 'top']],
      {
        inicio: 'clamp(top 86%)',
      },
    );
  }

  /* 2 · Filas: paleta + datos */
  for (const fila of todos('.reg', raiz)) {
    if (!ctx.debajo(fila)) continue;
    const paletas = todos('.reg__month, .reg__weekday', fila);
    entrada({
      elementos: todos('.reg__facts > div, .reg__causes, .reg__cancel, .reg__statement', fila),
      disparador: fila,
      /* El mismo punto que la capa común usa para la fila. */
      inicio: 'clamp(top 94%)',
      desde: { opacity: 0, y: 14 },
      hacia: { opacity: 1, y: 0, duration: 0.6, ease: ctx.salida, stagger: 0.06, delay: 0.24 },
      alRevelar: () =>
        paletas.forEach((p, i) => barajar(p, { duracion: 0.65, retraso: 0.12 + i * 0.1 })),
    });
  }

  /* 3 · Filtro. El script de la página aplica el filtro en `hashchange`;
     este oyente se registra después, así que ve el resultado ya aplicado. */
  let visibles = grupos.map((g) => !g.hidden);
  const mascaras = new WeakMap<Element, Trazo>();
  addEventListener('hashchange', () => {
    const ahora = grupos.map((g) => !g.hidden);
    let k = 0;
    grupos.forEach((g, i) => {
      gsap.killTweensOf(g);
      gsap.set(g, { clearProps: LIMPIAR });
      if (!ahora[i]) return;
      const vuelve = !visibles[i];
      gsap.fromTo(g, vuelve ? { opacity: 0, y: 32 } : { y: 16 }, {
        opacity: 1,
        y: 0,
        duration: vuelve ? 0.6 : 0.45,
        ease: ctx.salida,
        delay: k++ * 0.06,
        clearProps: LIMPIAR,
        onInterrupt: () => void gsap.set(g, { clearProps: LIMPIAR }),
      });
      const titulo = g.querySelector<HTMLElement>('.cal-group__title');
      if (!titulo) return;
      /* Una sola máscara por rótulo aunque se pulse rápido. */
      mascaras.get(titulo)?.quitar();
      const t = vuelve ? trazo(titulo, 'bottom') : null;
      if (t) {
        mascaras.set(titulo, t);
        t.dibujar({ duration: 0.6, ease: ctx.vaiven });
      }
    });
    visibles = ahora;
    /* La altura cambió; con el botón «atrás» no hay clic que lo avise. */
    requestAnimationFrame(() => ScrollTrigger.refresh());
  });
}
