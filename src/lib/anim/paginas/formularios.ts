/**
 * Subscripció y Contacte — formularios.
 *
 *  · Cada campo de texto dibuja su subrayado al enfocarlo (el mismo gesto que
 *    el compositor del xat: «el comunicat subratllat»).
 *  · Lo que queda por debajo entra escalonado. Solo con `opacity` y
 *    `transform`: un campo preparado sigue siendo enfocable, y si el foco
 *    llega antes que el scroll, se termina al instante.
 *  · Nunca se tocan las regiones vivas (`role="status"`, `role="alert"`) ni
 *    el botón de enviar (`.btn--solid` tiene imán en la capa común).
 *  · Subscripció: el filete que abre las dos respuestas y el filete grueso
 *    del aviso de edad se dibujan si están por debajo.
 */
import { type ContextoMovimiento, cascada, dibujarAlEntrar, subrayar, todos } from './comun';

export function formularios(ctx: ContextoMovimiento): void {
  const sub = document.querySelector<HTMLElement>('[data-anim="subscripcio"]');
  if (sub) {
    for (const c of todos('.sub__input', sub)) subrayar(c, ctx);
    const dos = sub.querySelector<HTMLElement>('.sub__two');
    if (dos) dibujarAlEntrar(ctx, dos, [[dos, 'top']]);
    const edad = sub.querySelector<HTMLElement>('.sub__block--age');
    if (edad) dibujarAlEntrar(ctx, edad, [[edad, 'left']], { inicio: 'clamp(top 88%)' });
    cascada(ctx, todos('.sub__block, .sub__field, .sub__check-row', sub), 'sub');
  }

  const ct = document.querySelector<HTMLElement>('[data-anim="contacte"]');
  if (ct) {
    for (const c of todos('input.form__input, textarea.form__input', ct)) subrayar(c, ctx);
    cascada(
      ctx,
      todos('.ct__email-block, .ct__form-title, .form__field, .form__turnstile', ct),
      'contacte',
    );
  }
}
