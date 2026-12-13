/**
 * paginas/comun.ts — piezas compartidas por las coreografías de página.
 *
 * CONTRATO (el mismo que movimiento.ts, DESIGN.md § 10)
 *  · Solo se prepara (se esconde) lo que está POR DEBAJO de la pantalla al
 *    arrancar (`ctx.debajo`). Lo que ya se ve, como mucho, recibe un efecto que
 *    no lo oculta.
 *  · Se esconde con `opacity`, NUNCA con `visibility`: un enlace o un campo
 *    preparado sigue siendo enfocable y legible por un lector de pantalla. Si
 *    el foco entra en algo preparado, se termina al instante.
 *  · Toda entrada termina sola en su estado final y deja el elemento sin
 *    estilos en línea (`clearProps`). Las reglas «dibujadas» no tocan el CSS:
 *    una máscara del color del fondo tapa el filete y se retira; al acabar, se
 *    borra del DOM.
 *  · Al imprimir se termina todo de golpe (`beforeprint`).
 *  · Cero colores literales: solo `var(--token)`.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { SplitText } from 'gsap/SplitText';
import { sonar } from '../sonido';

gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin, SplitText);

export interface ContextoMovimiento {
  /** Curva de salida (token --ease-out). */
  readonly salida: string;
  /** Curva de vaivén (token --ease-inout). */
  readonly vaiven: string;
  /** true si el elemento está todavía por debajo de la pantalla. */
  readonly debajo: (el: Element) => boolean;
}

/** Propiedades que una entrada deja en línea y que se borran al acabar. */
export const LIMPIAR = 'opacity,transform,transformOrigin,clipPath';

export const todos = <T extends Element = HTMLElement>(
  sel: string,
  raiz: ParentNode = document,
): T[] => [...raiz.querySelectorAll<T>(sel)];

/* ── Red de seguridad: impresión y foco ─────────────────────────────────── */

/** Elemento preparado → función que lo deja terminado al instante. */
const preparados = new Map<Element, () => void>();

/** Registra `els` como preparados; devuelve la función que los olvida. */
export function proteger(els: readonly Element[], acabar: () => void): () => void {
  for (const el of els) preparados.set(el, acabar);
  return () => {
    for (const el of els) if (preparados.get(el) === acabar) preparados.delete(el);
  };
}

let vigilando = false;
/** Se llama una vez por página, haya o no algo preparado. */
export function vigilar(): void {
  if (vigilando) return;
  vigilando = true;
  /* Tabulador dentro de algo aún preparado: se termina ya, sin animación. */
  document.addEventListener('focusin', (e) => {
    for (let n = e.target as Element | null; n; n = n.parentElement) {
      const acabar = preparados.get(n);
      if (acabar) return acabar();
    }
  });
  /*
   * Al imprimir, nada a medias. Se terminan las coreografías de página y, de
   * paso, las entradas de un solo uso de la capa común (titulares, sellos):
   * un titular preparado por debajo saldría en blanco en el papel. Las que van
   * atadas al scroll (`scrub`) no se tocan: no esconden nada.
   */
  addEventListener('beforeprint', () => {
    for (const acabar of new Set(preparados.values())) acabar();
    for (const st of ScrollTrigger.getAll()) {
      if (!st.vars.scrub && st.animation) st.animation.progress(1);
    }
  });
}

/**
 * Ejecuta `revelar` UNA vez, cuando `disparador` asoma por abajo. `end: 'max'`
 * hace que un salto de scroll (tecla Fin, ancla, scroll restaurado) que pase
 * de largo también lo dispare; `clamp()` evita que un elemento pegado al final
 * de la página se quede sin disparar. Devuelve la cancelación.
 */
export function alEntrar(
  disparador: Element,
  revelar: () => void,
  inicio = 'clamp(top 92%)',
): () => void {
  let hecho = false;
  let st: ScrollTrigger | null = null;
  const ir = (): void => {
    if (hecho) return;
    hecho = true;
    st?.kill();
    revelar();
  };
  st = ScrollTrigger.create({
    trigger: disparador,
    start: inicio,
    end: 'max',
    onEnter: ir,
    onLeave: ir,
    onEnterBack: ir,
  });
  if (hecho) st.kill();
  return () => {
    hecho = true;
    st?.kill();
  };
}

/* Escalonado entre entradas que se disparan en el mismo fotograma. */
const lotes = new Map<string, number>();
function turno(clave: string): number {
  const n = lotes.get(clave) ?? 0;
  lotes.set(clave, n + 1);
  if (n === 0) requestAnimationFrame(() => lotes.delete(clave));
  return n;
}

export interface Entrada {
  /** Elementos que se esconden (todos deben estar por debajo). */
  readonly elementos: readonly HTMLElement[];
  /** Estado inicial (gsap.set). */
  readonly desde: gsap.TweenVars;
  /** Llegada. Sin `onComplete`: lo pone `entrada`. */
  readonly hacia: gsap.TweenVars;
  /** Quién dispara (por defecto, el primero). */
  readonly disparador?: Element;
  readonly inicio?: string;
  /** Entradas con la misma clave que llegan juntas se escalonan. */
  readonly lote?: string;
  readonly escalon?: number;
  /** Algo que lanzar a la vez que la llegada (texto que se descifra…). */
  readonly alRevelar?: () => void;
  /** Algo más que hacer al terminar (quitar máscaras, deshacer un split…). */
  readonly alAcabar?: () => void;
}

/**
 * Prepara una entrada con red de seguridad: si se imprime, si el foco entra o
 * si la animación se interrumpe, el elemento queda en su estado final.
 */
export function entrada(e: Entrada): void {
  const els = [...e.elementos];
  const primero = els[0];
  if (!primero) return;
  gsap.set(els, e.desde);
  let tween: gsap.core.Tween | null = null;
  let terminado = false;
  let cancelar = (): void => {};
  let olvidar = (): void => {};
  const acabar = (): void => {
    if (terminado) return;
    terminado = true;
    cancelar();
    olvidar();
    tween?.kill();
    gsap.set(els, { clearProps: LIMPIAR });
    e.alAcabar?.();
  };
  olvidar = proteger(els, acabar);
  cancelar = alEntrar(
    e.disparador ?? primero,
    () => {
      const n = e.lote ? turno(e.lote) : 0;
      const retraso = Number(e.hacia.delay ?? 0) + n * (e.escalon ?? 0.07);
      tween = gsap.to(els, { ...e.hacia, delay: retraso, onComplete: acabar, onInterrupt: acabar });
      e.alRevelar?.();
    },
    e.inicio,
  );
}

/** Cada elemento por debajo entra solo, escalonado con los que llegan a la vez. */
export function cascada(
  ctx: ContextoMovimiento,
  els: readonly HTMLElement[],
  lote: string,
  vars: { y?: number; duracion?: number; escalon?: number } = {},
): void {
  for (const el of els) {
    if (!ctx.debajo(el)) continue;
    entrada({
      elementos: [el],
      lote,
      escalon: vars.escalon ?? 0.07,
      desde: { opacity: 0, y: vars.y ?? 24 },
      hacia: { opacity: 1, y: 0, duration: vars.duracion ?? 0.7, ease: ctx.salida },
    });
  }
}

/* ── Párrafos que suben por líneas desde su máscara ─────────────────────── */

/**
 * SplitText por LÍNEAS (no por letras): el texto sigue entero y en orden en
 * el DOM, así que `aria: 'none'` no le quita nada al lector de pantalla. Al
 * terminar se deshace el split: queda el HTML original.
 */
export function lineas(ctx: ContextoMovimiento, p: HTMLElement, lote = 'lineas'): void {
  if (!ctx.debajo(p)) return;
  const split = SplitText.create(p, { type: 'lines', mask: 'lines', aria: 'none' });
  const filas = split.lines;
  if (!filas.length) return split.revert();
  entrada({
    elementos: filas as HTMLElement[],
    disparador: p,
    lote,
    escalon: 0.12,
    desde: { yPercent: 105 },
    hacia: { yPercent: 0, duration: 0.85, ease: ctx.salida, stagger: 0.07 },
    /* Un enlace dentro del párrafo cae dentro de una línea: el foco lo
       termina por la red de seguridad de `entrada`. */
    alAcabar: () => split.revert(),
  });
}

/* ── Reglas que se dibujan: una máscara del color del fondo ─────────────── */

export type Lado = 'top' | 'bottom' | 'left';

const enUso = new WeakMap<HTMLElement, number>();
const posicionados = new WeakSet<HTMLElement>();

export interface Trazo {
  /** Retira la máscara: el filete «se dibuja». */
  readonly dibujar: (vars?: gsap.TweenVars) => gsap.core.Tween;
  /** Quita la máscara y deja el elemento como estaba. */
  readonly quitar: () => void;
}

/**
 * Tapa el filete `lado` de `host` con una máscara. Sin JS la máscara no
 * existe; con JS solo vive mientras se dibuja. No toca el CSS del componente
 * ni su borde: si algo falla, el filete se ve entero.
 */
export function trazo(host: HTMLElement, lado: Lado, fondo = 'var(--paper)'): Trazo | null {
  const cs = getComputedStyle(host);
  const px = (v: string): number => parseFloat(v) || 0;
  const bt = px(cs.borderTopWidth);
  const bb = px(cs.borderBottomWidth);
  const bl = px(cs.borderLeftWidth);
  const br = px(cs.borderRightWidth);
  const grosor = lado === 'top' ? bt : lado === 'bottom' ? bb : bl;
  /* Un `overflow` que no sea visible recortaría la máscara: mejor no tocar. */
  if (grosor <= 0 || cs.overflowX !== 'visible' || cs.overflowY !== 'visible') return null;

  const tapa = document.createElement('span');
  tapa.setAttribute('aria-hidden', 'true');
  const s = tapa.style;
  s.position = 'absolute';
  s.pointerEvents = 'none';
  s.backgroundColor = fondo;
  s.left = `${-bl}px`;
  if (lado === 'left') {
    s.width = `${bl}px`;
    s.top = `${-bt}px`;
    s.bottom = `${-bb}px`;
    s.transformOrigin = '50% 100%';
  } else {
    s.right = `${-br}px`;
    s.height = `${grosor}px`;
    if (lado === 'top') s.top = `${-grosor}px`;
    else s.bottom = `${-grosor}px`;
    s.transformOrigin = '100% 50%';
  }
  /* `position: relative` en línea solo si hace falta, y se cuenta: dos
     máscaras en el mismo elemento no se quitan la posición la una a la otra. */
  const usos = enUso.get(host) ?? 0;
  if (usos === 0 && cs.position === 'static') {
    host.style.position = 'relative';
    posicionados.add(host);
  }
  enUso.set(host, usos + 1);
  host.append(tapa);

  let quitada = false;
  const quitar = (): void => {
    if (quitada) return;
    quitada = true;
    gsap.killTweensOf(tapa);
    tapa.remove();
    const quedan = (enUso.get(host) ?? 1) - 1;
    enUso.set(host, quedan);
    if (quedan === 0 && posicionados.delete(host)) host.style.removeProperty('position');
  };
  const eje = lado === 'left' ? 'scaleY' : 'scaleX';
  return {
    quitar,
    dibujar: (vars = {}) => gsap.to(tapa, { [eje]: 0, duration: 0.9, ...vars, onComplete: quitar }),
  };
}

/** Dibuja uno o varios filetes en secuencia cuando `disparador` asoma. */
export function dibujarAlEntrar(
  ctx: ContextoMovimiento,
  disparador: HTMLElement,
  filetes: ReadonlyArray<readonly [HTMLElement, Lado]>,
  opciones: { inicio?: string; escalon?: number; duracion?: number; retraso?: number } = {},
): void {
  if (!ctx.debajo(disparador)) return;
  const trazos = filetes
    .map(([host, lado]) => trazo(host, lado))
    .filter((t): t is Trazo => t !== null);
  if (!trazos.length) return;
  let cancelar = (): void => {};
  const acabar = (): void => {
    cancelar();
    olvidar();
    for (const t of trazos) t.quitar();
  };
  const olvidar = proteger([disparador], acabar);
  cancelar = alEntrar(
    disparador,
    () => {
      trazos.forEach((t, i) =>
        t.dibujar({
          duration: opciones.duracion ?? 0.9,
          ease: ctx.vaiven,
          delay: (opciones.retraso ?? 0) + i * (opciones.escalon ?? 0.18),
        }),
      );
      /* Cuando el último termina, la página queda como sin JS. */
      gsap.delayedCall(
        (opciones.retraso ?? 0) +
          trazos.length * (opciones.escalon ?? 0.18) +
          (opciones.duracion ?? 0.9),
        acabar,
      );
    },
    opciones.inicio,
  );
}

/* ── Texto que se «descifra» y acaba EXACTAMENTE en el original ─────────── */

const originales = new WeakMap<Element, string>();
let ultimoFlap = 0;

export const CIFRAS = '0123456789';

/**
 * ScrambleText temporal. Solo sobre texto puro de UNA línea y sin `<`/`&` (el
 * plugin escribe innerHTML). Por defecto baraja con SUS PROPIAS letras: los
 * anchos se parecen a los del original y no aparecen mayúsculas que no
 * estuvieran. Mientras dura, el ancho se congela y lo que sobresalga se
 * recorta (`overflow-x: clip`): el texto vecino ni salta ni queda pisado.
 * Al acabar, o si se interrumpe, se restaura el `textContent` original tal
 * cual (espacios incluidos) y se borran los estilos.
 */
export function barajar(
  el: HTMLElement,
  opciones: { duracion?: number; chars?: string; retraso?: number } = {},
): gsap.core.Tween | null {
  if (el.children.length) return null;
  const crudo = originales.get(el) ?? el.textContent ?? '';
  const texto = crudo.replace(/\s+/g, ' ').trim();
  if (!texto || /[<&]/.test(texto)) return null;
  const rango = document.createRange();
  rango.selectNodeContents(el);
  if (rango.getClientRects().length > 1) return null;
  originales.set(el, crudo);
  gsap.killTweensOf(el, 'scrambleText');

  const enLinea = getComputedStyle(el).display === 'inline';
  const ancho = el.getBoundingClientRect().width;
  const restaurar = (): void => {
    el.textContent = crudo;
    el.style.removeProperty('width');
    el.style.removeProperty('white-space');
    el.style.removeProperty('overflow-x');
    if (enLinea) el.style.removeProperty('display');
  };
  if (enLinea) el.style.display = 'inline-block';
  el.style.width = `${ancho}px`;
  el.style.whiteSpace = 'nowrap';
  el.style.overflowX = 'clip';
  const propias = [...new Set(texto.replace(/\s/g, ''))].join('');
  const duracion = opciones.duracion ?? 0.7;
  return gsap.to(el, {
    duration: duracion,
    delay: opciones.retraso ?? 0,
    ease: 'none',
    scrambleText: {
      text: texto,
      chars: opciones.chars ?? propias,
      speed: 0.6,
      revealDelay: duracion * 0.3,
    },
    onStart: () => {
      /* Un solo «clac» por tanda, no uno por fila. */
      const ahora = performance.now();
      if (ahora - ultimoFlap > 260) {
        ultimoFlap = ahora;
        sonar('flap');
      }
    },
    onComplete: restaurar,
    onInterrupt: restaurar,
  });
}

/* ── Subrayado que se dibuja al enfocar un campo ────────────────────────── */

/**
 * Una línea de tinta de `--rule` bajo el campo, de izquierda a derecha al
 * enfocar y fuera al salir. Es decoración: el anillo de foco del sistema
 * sigue ahí. La línea es un hermano `aria-hidden` con posición absoluta; se
 * coloca con offsetLeft/Top, que comparten el mismo bloque contenedor.
 */
export function subrayar(campo: HTMLElement, ctx: ContextoMovimiento): void {
  const padre = campo.parentElement;
  if (!padre) return;
  let linea: HTMLSpanElement | null = null;

  const colocar = (): HTMLSpanElement => {
    if (!linea) {
      linea = document.createElement('span');
      linea.setAttribute('aria-hidden', 'true');
      const s = linea.style;
      s.position = 'absolute';
      s.pointerEvents = 'none';
      s.backgroundColor = 'var(--ink)';
      s.height = 'var(--rule)';
      padre.append(linea);
      gsap.set(linea, { scaleX: 0, transformOrigin: '0% 50%' });
    }
    linea.style.left = `${campo.offsetLeft}px`;
    linea.style.width = `${campo.offsetWidth}px`;
    linea.style.top = `calc(${campo.offsetTop + campo.offsetHeight}px - var(--rule))`;
    return linea;
  };
  const recolocar = (): void => void colocar();

  campo.addEventListener('focus', () => {
    addEventListener('resize', recolocar);
    /* Un fotograma después: si el campo estaba preparado (con transform), la
       red de seguridad del foco ya lo ha terminado y las medidas son las
       buenas. Medido en móvil: sin esto la línea caía 921 px más arriba. */
    requestAnimationFrame(() => {
      if (document.activeElement !== campo) return;
      const l = colocar();
      gsap.killTweensOf(l);
      gsap.set(l, { transformOrigin: '0% 50%' });
      gsap.to(l, { scaleX: 1, duration: 0.45, ease: ctx.salida });
    });
  });
  campo.addEventListener('blur', () => {
    removeEventListener('resize', recolocar);
    const l = linea;
    if (!l) return;
    gsap.killTweensOf(l);
    /* Llena: sale por la derecha. A medias: se recoge por donde vino. */
    if (Number(gsap.getProperty(l, 'scaleX')) > 0.99) gsap.set(l, { transformOrigin: '100% 50%' });
    gsap.to(l, { scaleX: 0, duration: 0.32, ease: ctx.vaiven });
  });
}
