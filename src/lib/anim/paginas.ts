/**
 * paginas.ts — coreografías PROPIAS de cada página (calendario, comunicado,
 * mapa, xat, qui som…). El núcleo común vive en movimiento.ts; aquí solo lo
 * que es de una página concreta. Mismo contrato: nunca se esconde lo que ya
 * se ve (`ctx.debajo`), curvas de tokens (`ctx.salida`, `ctx.vaiven`).
 *
 * Cada coreografía se ancla a un `data-anim="…"` de su página y, si no lo
 * encuentra, no hace nada. Una que falle no tumba a las demás. Los módulos se
 * importan de forma estática: van en el mismo trozo diferido que movimiento.
 * Las piezas compartidas (máscaras de filete, paletas, subrayado, red de
 * seguridad para el foco y la impresión) están en paginas/comun.ts.
 */
import { type ContextoMovimiento, vigilar } from './paginas/comun';
import { calendario } from './paginas/calendario';
import { comunicado } from './paginas/comunicado';
import { comunicados } from './paginas/comunicados';
import { mapa } from './paginas/mapa';
import { xat } from './paginas/xat';
import { quisom } from './paginas/quisom';
import { registro } from './paginas/registro';
import { formularios } from './paginas/formularios';

export type { ContextoMovimiento };

const COREOGRAFIAS = [
  calendario,
  comunicado,
  comunicados,
  mapa,
  xat,
  quisom,
  registro,
  formularios,
];

export function iniciarPaginas(ctx: ContextoMovimiento): void {
  /* Foco e impresión: se vigilan en todas las páginas (ver comun.ts). */
  vigilar();
  /*
   * «Por debajo» ESTRICTO: la caja empieza fuera de la pantalla. El criterio
   * común (95 % del alto) daba por «debajo» lo que asoma en la franja inferior
   * del 5 %, que ya se ve en la primera pintura: esconderlo era hacer
   * desaparecer algo que la persona estaba viendo (medido: una entrada del
   * registro de cambios a 874 px en una ventana de 900).
   */
  const estricto: ContextoMovimiento = {
    ...ctx,
    debajo: (el) => ctx.debajo(el) && el.getBoundingClientRect().top >= innerHeight,
  };
  for (const coreografia of COREOGRAFIAS) {
    try {
      coreografia(estricto);
    } catch (err) {
      /* Una página sin su coreografía sigue completa y quieta. */
      console.warn('[paginas]', coreografia.name, err);
    }
  }
}
