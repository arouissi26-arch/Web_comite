/**
 * Mapa — los puntos de concentración.
 *
 *  1. Al pulsar «Carrega el mapa», el lienzo se DESPLIEGA de arriba abajo
 *     (lo que aparece no estaba visible: no se oculta nada) y los marcadores
 *     caen después, uno a uno. Se mueve la caja interior del marcador, nunca
 *     el `.leaflet-marker-icon`, cuyo transform es la posición que pone
 *     Leaflet. No depende de las teselas: si no llegan, se despliega igual.
 *  2. En la lista, el filete de cabecera se dibuja y, en cada punto que entra
 *     por abajo, su número (decorativo, `aria-hidden`) se descifra y sus datos
 *     llegan detrás. La fila la mueve la capa común.
 *  El aviso `aria-live` del estado del mapa no se toca.
 */
import { gsap } from 'gsap';
import { sonar } from '../sonido';
import {
  type ContextoMovimiento,
  CIFRAS,
  LIMPIAR,
  barajar,
  dibujarAlEntrar,
  entrada,
  todos,
} from './comun';

function desplegar(lienzo: HTMLElement, ctx: ContextoMovimiento): void {
  sonar('barrido');
  gsap.fromTo(
    lienzo,
    { clipPath: 'inset(0% 0% 100% 0%)' },
    {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: 0.95,
      ease: ctx.vaiven,
      clearProps: LIMPIAR,
      onInterrupt: () => void gsap.set(lienzo, { clearProps: LIMPIAR }),
    },
  );
  const cajas = todos('.map-pin__box', lienzo);
  if (!cajas.length) return;
  gsap.fromTo(
    cajas,
    { opacity: 0, scale: 0.2 },
    {
      opacity: 1,
      scale: 1,
      duration: 0.55,
      ease: ctx.salida,
      stagger: 0.07,
      delay: 0.5,
      clearProps: LIMPIAR,
      onInterrupt: () => void gsap.set(cajas, { clearProps: LIMPIAR }),
    },
  );
}

export function mapa(ctx: ContextoMovimiento): void {
  const raiz = document.querySelector<HTMLElement>('[data-anim="mapa"]');
  if (!raiz) return;

  /* 1 · El lienzo: se espera a que el script del mapa le quite `hidden`.
     Los marcadores se crean en el mismo turno, así que ya existen aquí. */
  const lienzo = raiz.querySelector<HTMLElement>('[data-map]');
  if (lienzo?.hidden) {
    const obs = new MutationObserver(() => {
      if (lienzo.hidden) return;
      obs.disconnect();
      desplegar(lienzo, ctx);
    });
    obs.observe(lienzo, { attributes: true, attributeFilter: ['hidden'] });
  }

  /* 2 · La lista de puntos */
  const lista = document.querySelector<HTMLElement>('.points__list');
  if (lista) dibujarAlEntrar(ctx, lista, [[lista, 'top']], { inicio: 'clamp(top 90%)' });
  for (const punto of todos('.point')) {
    if (!ctx.debajo(punto)) continue;
    const n = punto.querySelector<HTMLElement>('.point__n');
    entrada({
      elementos: todos('.point__name, .point__facts > div', punto),
      disparador: punto,
      inicio: 'clamp(top 94%)',
      desde: { opacity: 0, x: -12 },
      hacia: { opacity: 1, x: 0, duration: 0.55, ease: ctx.salida, stagger: 0.06, delay: 0.2 },
      alRevelar: () => {
        if (n) barajar(n, { duracion: 0.5, chars: CIFRAS, retraso: 0.1 });
      },
    });
  }
}
