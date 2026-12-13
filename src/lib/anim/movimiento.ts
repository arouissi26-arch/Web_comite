/**
 * movimiento.ts — la capa GSAP. Se carga DIFERIDA (ver loader.ts).
 *
 * CONTRATO (DESIGN.md § 10)
 *  · Nunca esconde algo que la persona ya está viendo: solo prepara lo que
 *    está POR DEBAJO de la pantalla al arrancar. Si GSAP no llega (3G, error),
 *    la página está completa y quieta; no hay nada oculto esperando.
 *  · Nada preparado se queda escondido: cada entrada se apunta en `pendientes`
 *    y, si el scroll se para con el elemento asomando, se completa sola
 *    (`revisar`). Los disparos usan `clamp()`: también llegan al final de una
 *    página corta. Las entradas son de UNA vez y por tiempo, no por scroll:
 *    parar a mitad no deja texto a medio encender.
 *  · Al acabar, el texto partido (SplitText) vuelve a su HTML original y las
 *    filas pierden sus estilos en línea: no queda máscara ni transform.
 *  · Curvas y duraciones salen de tokens.css (se leen en ejecución).
 *  · Cero colores aquí: el color vive en CSS.
 *  · No se anima ningún número de la cuenta atrás tic a tic (es un dato).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { CustomEase } from 'gsap/CustomEase';
import { sonar } from './sonido';
import { iniciarPaginas } from './paginas';

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, CustomEase);
ScrollTrigger.config({ ignoreMobileResize: true });

/** `cubic-bezier(a, b, c, d)` del token → curva de GSAP. */
function curva(token: string, reserva: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(token);
  const n = v.match(/-?\d*\.?\d+/g)?.map(Number);
  if (!n || n.length !== 4) return reserva;
  CustomEase.create(token, `M0,0 C${n[0]},${n[1]} ${n[2]},${n[3]} 1,1`);
  return token;
}

let SALIDA = 'power4.out';
let VAIVEN = 'power3.inOut';

/** Disparo común. `clamp`: si la página no da para subirlo, salta al final. */
const INICIO = 'clamp(top 88%)';

/**
 * ¿Está ENTERO por debajo de lo que se ve, y se puede llegar a él? Solo eso
 * se prepara. Con `top > 95 %` se escondía una fila que ya asomaba en la
 * primera pintura (874 px en una ventana de 900). Lo segundo evita esconder
 * algo que el scroll nunca alcanzaría.
 */
const debajo = (el: Element): boolean => {
  const r = el.getBoundingClientRect();
  if (r.top < innerHeight) return false;
  const max = (document.scrollingElement ?? document.documentElement).scrollHeight - innerHeight;
  return r.top + scrollY - innerHeight * 0.85 <= max;
};
const todos = <T extends Element = HTMLElement>(sel: string): T[] => [
  ...document.querySelectorAll<T>(sel),
];

/* ── Registro de entradas pendientes ──────────────────────────────────── */
const pendientes = new Map<Element, () => void>();

/** Marca para imprimir entero (components.css § MOTION, @media print). */
const marcar = (el: Element): void => el.setAttribute('data-mov', '');

/** Apunta una entrada: se lanza al llegar al disparo o al parar asomando. */
function apuntar(el: Element, lanzar: () => void, start = INICIO): void {
  marcar(el);
  const ir = (): void => {
    if (pendientes.delete(el)) lanzar();
  };
  pendientes.set(el, ir);
  ScrollTrigger.create({ trigger: el, start, once: true, onEnter: ir });
}

/** Si el scroll se para con algo preparado asomando, se completa ya. */
function revisar(): void {
  for (const [el, ir] of pendientes) if (el.getBoundingClientRect().top < innerHeight) ir();
}

/**
 * Lleva un elemento preparado a su estado FINAL ya: lo lanza si estaba
 * pendiente y completa sus tweens (y los de su interior). Para el foco con
 * teclado y para imprimir.
 */
function terminar(el: Element): void {
  pendientes.get(el)?.();
  for (const t of gsap.getTweensOf([el, ...el.querySelectorAll('*')])) t.progress(1);
}

/** Deshace el partido de texto cuando el navegador tenga un momento. */
const deshacer = (s: SplitText): void => {
  requestAnimationFrame(() => s.revert());
};

/* ── 1 · Barra de lectura ─────────────────────────────────────────────── */
function barraLectura(): void {
  const barra = document.querySelector('.scroll-progress');
  if (!barra) return;
  gsap.to(barra, {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.25 },
  });
}

/* ── 2 · Titulares de sección: líneas que suben desde su máscara ──────── */
/* Sin `.cal-group__title`: lleva el número en un elemento aparte y el corte
   por líneas se comía el espacio («Passades1»). */
const TITULARES = [
  '.quick__title',
  '.purpose__title',
  '.strip__title',
  '.points__title',
  '.st-year__title',
  '.about__h2',
  '.doc__changes-title',
  '.sheet__title',
  '.purpose__subtitle',
].join(',');

function titulares(): void {
  for (const el of todos(TITULARES)) {
    if (!debajo(el)) continue;
    let anim: gsap.core.Tween | null = null;
    let lanzado = false;
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'mov-l',
      aria: 'none',
      /* Si cambia el ancho ANTES de entrar, se vuelven a cortar las líneas. */
      autoSplit: true,
      onSplit: (s) => {
        anim = gsap.from(s.lines, {
          yPercent: 112,
          duration: 0.95,
          ease: SALIDA,
          stagger: 0.08,
          paused: !lanzado,
          onComplete: () => deshacer(s),
        });
        return anim;
      },
    });
    apuntar(el, () => {
      lanzado = true;
      anim?.play();
    });
  }
}

/* ── 3 · Filas: entran escalonadas; su número grande, con retraso ─────── */
const FILAS = '.quick__item, .st-row, .reg, .point, .log__item, .purpose__col';
const NUMERO = '.st-row__num, .reg__day, .quick__n';
const LIMPIAR = 'opacity,visibility,transform';

function mostrarFilas(lote: Element[]): void {
  gsap.to(lote, {
    opacity: 1,
    y: 0,
    duration: 0.85,
    ease: SALIDA,
    stagger: 0.07,
    clearProps: LIMPIAR,
  });
  lote.forEach((fila, i) => {
    const num = fila.querySelector(NUMERO);
    if (!num) return;
    gsap.from(num, {
      yPercent: 60,
      scale: 0.86,
      transformOrigin: '0% 100%',
      duration: 1,
      ease: SALIDA,
      delay: 0.06 + i * 0.07,
      clearProps: 'transform',
    });
  });
}

function filas(): void {
  const lista = todos(FILAS).filter(debajo);
  if (!lista.length) return;
  /* Solo opacidad, nunca `visibility`: sus enlaces siguen en el orden de
     tabulación (y `focusin` las completa al instante, ver `terminar`). */
  gsap.set(lista, { opacity: 0, y: 48 });
  for (const el of lista) {
    marcar(el);
    pendientes.set(el, () => {
      if (pendientes.delete(el)) mostrarFilas([el]);
    });
  }
  ScrollTrigger.batch(lista, {
    start: INICIO,
    once: true,
    onEnter: (lote) => {
      const nuevas = lote.filter((el) => pendientes.delete(el));
      if (nuevas.length) mostrarFilas(nuevas);
    },
  });
}

/* ── 4 · Sellos: caen como un tampón ──────────────────────────────────── */
function sellos(): void {
  for (const el of todos('.stamp:not(.stamp--compact)')) {
    if (!debajo(el)) continue;
    gsap.set(el, { opacity: 0, scale: 1.6 });
    apuntar(el, () =>
      gsap.to(el, {
        opacity: 1,
        scale: 1,
        duration: 0.26,
        delay: 0.18,
        ease: 'power3.in',
        clearProps: LIMPIAR,
        onComplete: () => sonar('sello'),
      }),
    );
  }
}

/* ── 5 · Placas del marcador: el rotulador pasa de izquierda a derecha ── */
function placas(): void {
  for (const el of todos('.mark-plate')) {
    if (!debajo(el)) continue;
    /* Valores explícitos en los dos extremos: de un `inset()` a `none` GSAP
       no sabe interpolar y la placa aparecía de golpe al final. */
    gsap.set(el, { clipPath: 'inset(0% 100% 0% 0%)' });
    apuntar(el, () =>
      gsap.to(el, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.8,
        ease: VAIVEN,
        clearProps: 'clipPath',
      }),
    );
  }
}

/*
 * ── 6 · La frase del propósito se «enciende» palabra a palabra ─────────
 * UNA VEZ y por tiempo (≈1,4 s), al asomar. Antes iba atada al scroll: quien
 * se paraba a mitad dejaba el texto verbatim de la comisión al 18 % de
 * opacidad (≈1,6:1 sobre tinta, muy por debajo de AA). Ahora es imposible.
 */
function proposito(): void {
  const el = document.querySelector<HTMLElement>('.purpose__statement');
  if (!el || !debajo(el)) return;
  let anim: gsap.core.Tween | null = null;
  SplitText.create(el, {
    type: 'words',
    wordsClass: 'mov-w',
    aria: 'none',
    onSplit: (s) => {
      anim = gsap.fromTo(
        s.words,
        { opacity: 0.16 },
        {
          opacity: 1,
          duration: 0.5,
          ease: 'power1.out',
          stagger: 0.024,
          paused: true,
          onComplete: () => deshacer(s),
        },
      );
      return anim;
    },
  });
  apuntar(el, () => anim?.play(), 'clamp(top 92%)');
}

/*
 * ── 7 · El rótulo del pie: letras que suben con el scroll ──────────────
 * Decorativo (`aria-hidden`). Va atado al scroll a propósito y acaba cuando
 * el rótulo entero está a la vista; el `overflow: hidden` del propio rótulo
 * es la máscara.
 */
function rotuloPie(): void {
  const el = document.querySelector<HTMLElement>('.site-footer__poster');
  if (!el || !debajo(el)) return;
  marcar(el);
  SplitText.create(el, {
    type: 'chars',
    charsClass: 'mov-c',
    aria: 'none',
    onSplit: (s) =>
      gsap.from(s.chars, {
        yPercent: 105,
        ease: 'none',
        stagger: { each: 0.12, from: 'center' },
        scrollTrigger: {
          trigger: el,
          start: 'clamp(top bottom)',
          end: 'clamp(bottom bottom)',
          scrub: 0.6,
        },
      }),
  });
}

/* ── 8 · Referencias que se «descifran» (CEFA-2027-003, 003…) ────────── */
function descifrar(el: HTMLElement, duracion = 1): void {
  const texto = el.dataset['texto'] ?? el.textContent?.trim() ?? '';
  el.dataset['texto'] = texto;
  gsap.to(el, {
    duration: duracion,
    overwrite: true,
    scrambleText: { text: texto, chars: '0123456789', speed: 0.7, revealDelay: 0.15 },
    ease: 'none',
  });
}

function referencias(): void {
  for (const el of todos('.sheet__ref')) {
    if (debajo(el)) apuntar(el, () => descifrar(el, 1.3), 'clamp(top 85%)');
  }
  /* Al pasar por un comunicado (con ratón), su número se vuelve a imprimir. */
  if (!matchMedia('(hover: hover)').matches) return;
  for (const fila of todos('.st-row__link')) {
    const num = fila.querySelector<HTMLElement>('.st-row__num');
    if (num) fila.addEventListener('pointerenter', () => descifrar(num, 0.5));
  }
}

/*
 * ── 9 · Botones con imán (solo ratón) ──────────────────────────────────
 * Solo con puntero fino y hover real: en táctil no existe. Se mueve la caja
 * entera (el anillo de foco va con ella) y vuelve a su sitio al salir el
 * puntero, al perder el foco la ventana y antes de irse de la página.
 */
function imanes(): void {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const botones = todos('.btn--solid, .lang-switch, .sound-toggle');
  for (const el of botones) {
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      gsap.to(el, {
        x: (e.clientX - (r.left + r.width / 2)) * 0.28,
        y: (e.clientY - (r.top + r.height / 2)) * 0.36,
        duration: 0.45,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    });
    el.addEventListener('pointerleave', () => {
      gsap.to(el, {
        x: 0,
        y: 0,
        duration: 0.8,
        ease: 'elastic.out(1, 0.45)',
        overwrite: 'auto',
        clearProps: 'transform',
      });
    });
  }
  const todosASu = (): void => {
    gsap.killTweensOf(botones);
    gsap.set(botones, { clearProps: 'transform' });
  };
  addEventListener('blur', todosASu);
  addEventListener('pagehide', todosASu);
}

/* ── 10 · El cartel de la portada se aleja al bajar ───────────────────── */
function cartel(): void {
  const hero = document.querySelector('.hero');
  const num = document.querySelector('.hero__number');
  if (!hero || !num) return;
  gsap.to(num, {
    yPercent: -14,
    scale: 0.94,
    transformOrigin: '0% 100%',
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });
}

export async function iniciarMovimiento(): Promise<void> {
  SALIDA = curva('--ease-out', SALIDA);
  VAIVEN = curva('--ease-inout', VAIVEN);
  /* Las líneas se cortan con la fuente REAL, no con la de reserva. */
  await document.fonts.ready;
  document.documentElement.classList.add('gsap');

  barraLectura();
  titulares();
  filas();
  sellos();
  placas();
  proposito();
  rotuloPie();
  referencias();
  imanes();
  cartel();
  iniciarPaginas({ salida: SALIDA, vaiven: VAIVEN, debajo });

  ScrollTrigger.addEventListener('scrollEnd', revisar);
  ScrollTrigger.addEventListener('refresh', revisar);
  ScrollTrigger.refresh();
  /* El filtro del calendario cambia la altura de la página. */
  document.addEventListener('click', (e) => {
    if ((e.target as Element | null)?.closest('[data-cal-filter]')) {
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }
  });
  /* El foco con teclado nunca cae en algo a medio aparecer. */
  document.addEventListener('focusin', (e) => {
    const el = (e.target as Element | null)?.closest('[data-mov]');
    if (el) terminar(el);
  });
  /* Antes de imprimir, todo lo preparado a su estado final (y el CSS de
     @media print lo asegura aunque este evento no llegue). */
  addEventListener('beforeprint', () => {
    for (const el of todos('[data-mov]')) terminar(el);
  });
}
