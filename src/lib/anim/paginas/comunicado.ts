/**
 * Comunicado — un documento que se imprime.
 *
 *  1. El número oficial (CEFA-AAAA-NNN) se «imprime» con cifras que se
 *     descifran y acaban en el número exacto. Es el único efecto sobre algo
 *     que ya se ve al abrir: no lo oculta, y solo se hace si las cifras caben
 *     en una línea (si no, el número se queda quieto).
 *  2. Los párrafos que están por debajo bajan como tinta: se destapan de
 *     arriba abajo mientras suben un poco.
 *  3. El registro de cambios dibuja su regla y cada versión pasa como una
 *     paleta; después llegan la nota final y la barra de acciones.
 *  El sello y el rótulo del registro los mueve la capa común.
 *  Al imprimir, todo queda terminado (ver comun.ts, `beforeprint`).
 */
import {
  type ContextoMovimiento,
  CIFRAS,
  alEntrar,
  barajar,
  cascada,
  dibujarAlEntrar,
  entrada,
  todos,
} from './comun';

/** ¿Cabe el número en una línea aunque todas sus letras fueran cifras? */
function cabeEnCifras(el: HTMLElement): boolean {
  const original = el.textContent ?? '';
  const largo = original.trim().length;
  const rango = document.createRange();
  rango.selectNodeContents(el);
  el.textContent = '0'.repeat(largo);
  const ancho = rango.getBoundingClientRect().width;
  el.textContent = original;
  const caja = el.parentElement?.getBoundingClientRect().width ?? 0;
  return ancho > 0 && ancho <= caja;
}

export function comunicado(ctx: ContextoMovimiento): void {
  const raiz = document.querySelector<HTMLElement>('[data-anim="comunicat"]');
  if (!raiz) return;

  /* 1 · El número oficial */
  const ref = raiz.querySelector<HTMLElement>('.doc__ref-num');
  if (ref && cabeEnCifras(ref)) {
    const imprimir = (): void => void barajar(ref, { duracion: 1.1, chars: CIFRAS, retraso: 0.1 });
    if (ctx.debajo(ref)) alEntrar(ref, imprimir);
    else imprimir();
  }

  /* 2 · Párrafos: tinta que baja */
  for (const p of todos('.doc__body > *', raiz)) {
    if (!ctx.debajo(p)) continue;
    entrada({
      elementos: [p],
      lote: 'doc-cuerpo',
      escalon: 0.09,
      desde: { opacity: 0, y: 18, clipPath: 'inset(0% 0% 100% 0%)' },
      hacia: {
        opacity: 1,
        y: 0,
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.95,
        ease: ctx.salida,
      },
    });
  }

  /* 3 · Registro de cambios */
  const cambios = raiz.querySelector<HTMLElement>('.doc__changes');
  if (cambios) dibujarAlEntrar(ctx, cambios, [[cambios, 'top']], { inicio: 'clamp(top 90%)' });
  for (const li of todos('.doc__change', raiz)) {
    if (!ctx.debajo(li)) continue;
    const version = li.querySelector<HTMLElement>('.doc__change-v');
    entrada({
      elementos: [li],
      lote: 'doc-cambios',
      escalon: 0.08,
      desde: { opacity: 0, y: 16 },
      hacia: { opacity: 1, y: 0, duration: 0.65, ease: ctx.salida },
      alRevelar: () => {
        if (version) barajar(version, { duracion: 0.6, retraso: 0.08 });
      },
    });
  }

  /* 4 · Nota final y acciones (la barra entera: el botón sólido tiene imán
     propio en la capa común y no se le toca el transform). */
  cascada(ctx, todos('.doc__never-silent, .doc__actions', raiz), 'doc-pie', { y: 20 });
}
