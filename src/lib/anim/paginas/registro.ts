/**
 * Registre de canvis — una tabla de fechas.
 *
 *  1. La regla gruesa que abre la lista se dibuja si está por debajo.
 *  2. En cada cambio que entra por abajo, la fecha y la versión pasan como
 *     una paleta (acaban en el texto exacto) y la etiqueta de tipo se destapa
 *     de izquierda a derecha. La fila la mueve la capa común.
 *  3. La nota final («ningún cambio en silencio») dibuja su filete amarillo de
 *     arriba abajo. El texto no se toca: solo el filete.
 */
import { type ContextoMovimiento, barajar, dibujarAlEntrar, entrada, todos } from './comun';

export function registro(ctx: ContextoMovimiento): void {
  const raiz = document.querySelector<HTMLElement>('[data-anim="registre"]');
  if (!raiz) return;

  const lista = raiz.querySelector<HTMLElement>('.log__list');
  if (lista) dibujarAlEntrar(ctx, lista, [[lista, 'top']], { duracion: 1.1 });

  for (const item of todos('.log__item', raiz)) {
    if (!ctx.debajo(item)) continue;
    const fecha = item.querySelector<HTMLElement>('.log__date time');
    const version = item.querySelector<HTMLElement>('.log__ver');
    const tipo = item.querySelector<HTMLElement>('.log__kind');
    const paletas = (): void => {
      if (fecha) barajar(fecha, { duracion: 0.8, retraso: 0.12 });
      if (version) barajar(version, { duracion: 0.6, retraso: 0.24 });
    };
    if (tipo) {
      entrada({
        elementos: [tipo],
        disparador: item,
        inicio: 'clamp(top 94%)',
        desde: { clipPath: 'inset(0% 100% 0% 0%)' },
        hacia: { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: ctx.vaiven, delay: 0.3 },
        alRevelar: paletas,
      });
    }
  }

  const regla = raiz.querySelector<HTMLElement>('.log__rule');
  if (regla) dibujarAlEntrar(ctx, regla, [[regla, 'left']], { inicio: 'clamp(top 90%)' });
}
