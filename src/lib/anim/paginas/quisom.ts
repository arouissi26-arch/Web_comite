/**
 * Qui som — la declaración, bloque a bloque.
 *
 *  1. Cada bloque abre con su regla de 2 px, que se dibuja al asomar; sus
 *     párrafos suben por líneas desde una máscara (el rótulo lo mueve la capa
 *     común).
 *  2. El aviso de «pendiente» se destapa de izquierda a derecha, como una
 *     placa, con su borde discontinuo.
 *  3. La regla gruesa de los datos de contacto se dibuja ATADA AL SCROLL
 *     (scrub) y, cuando llega al final, se queda dibujada: no se borra al
 *     volver a subir. El final está limitado al scroll máximo (`clamp`), así
 *     que siempre se alcanza.
 */
import {
  type ContextoMovimiento,
  cascada,
  dibujarAlEntrar,
  entrada,
  lineas,
  proteger,
  todos,
  trazo,
} from './comun';

export function quisom(ctx: ContextoMovimiento): void {
  const raiz = document.querySelector<HTMLElement>('[data-anim="quisom"]');
  if (!raiz) return;

  /* 1 · Bloques y párrafos */
  for (const bloque of todos('.about__block', raiz)) {
    dibujarAlEntrar(ctx, bloque, [[bloque, 'top']], { inicio: 'clamp(top 88%)' });
  }
  for (const p of todos('.about__p, .pending__body', raiz)) lineas(ctx, p, 'quisom-p');
  cascada(ctx, todos('.members__item, .about__note', raiz), 'quisom-membres', { y: 14 });

  /* 2 · El aviso pendiente */
  const pendiente = raiz.querySelector<HTMLElement>('.pending');
  if (pendiente && ctx.debajo(pendiente)) {
    entrada({
      elementos: [pendiente],
      desde: { clipPath: 'inset(0% 100% 0% 0%)' },
      hacia: { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: ctx.vaiven },
    });
  }

  /* 3 · Datos: regla gruesa con scrub, filas detrás */
  const datos = raiz.querySelector<HTMLElement>('.facts');
  if (datos && ctx.debajo(datos)) {
    const t = trazo(datos, 'top');
    if (t) {
      const tw = t.dibujar({
        ease: 'none',
        duration: 1,
        scrollTrigger: {
          trigger: datos,
          start: 'top 96%',
          end: 'clamp(top 55%)',
          scrub: 0.5,
        },
      });
      /* Al imprimir o si el foco entra antes de tiempo: dibujada del todo.
         `dibujar` ya quita la máscara al completarse. */
      const olvidar = proteger([datos], () => {
        olvidar();
        tw.scrollTrigger?.kill();
        t.quitar();
      });
      tw.eventCallback('onComplete', () => {
        olvidar();
        tw.scrollTrigger?.kill();
        t.quitar();
      });
    }
    cascada(ctx, todos('.facts__row', datos), 'quisom-datos', { y: 16 });
  }
}
