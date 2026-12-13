/**
 * movimiento.ts — la capa GSAP. Se carga DIFERIDA (ver loader.ts).
 *
 * CONTRATO (DESIGN.md § 10)
 *  · Nunca esconde algo que la persona ya está viendo: solo prepara lo que
 *    está POR DEBAJO de la pantalla al arrancar. Si GSAP no llega (3G, error),
 *    la página está completa y quieta; no hay nada oculto esperando.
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

/** ¿Está todavía por debajo de lo que se ve? Solo eso se prepara. */
const debajo = (el: Element): boolean => el.getBoundingClientRect().top > innerHeight * 0.95;
const todos = <T extends Element = HTMLElement>(sel: string): T[] => [
  ...document.querySelectorAll<T>(sel),
];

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
const TITULARES = [
  '.quick__title',
  '.purpose__title',
  '.strip__title',
  '.cal-group__title',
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
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      aria: 'none',
      autoSplit: true,
      onSplit: (s) =>
        gsap.from(s.lines, {
          yPercent: 115,
          duration: 1,
          ease: SALIDA,
          stagger: 0.09,
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        }),
    });
  }
}

/* ── 3 · Filas: entran escalonadas; su número grande, con retraso ─────── */
const FILAS = '.quick__item, .st-row, .reg, .point, .log__item, .purpose__col';
const NUMERO = '.st-row__num, .reg__day, .quick__n';

function filas(): void {
  const pendientes = todos(FILAS).filter(debajo);
  if (!pendientes.length) return;
  gsap.set(pendientes, { autoAlpha: 0, y: 56 });
  ScrollTrigger.batch(pendientes, {
    start: 'top 94%',
    once: true,
    onEnter: (lote) => {
      gsap.to(lote, { autoAlpha: 1, y: 0, duration: 0.9, ease: SALIDA, stagger: 0.08 });
      lote.forEach((fila, i) => {
        const num = fila.querySelector(NUMERO);
        if (num) {
          gsap.from(num, {
            yPercent: 70,
            scale: 0.86,
            transformOrigin: '0% 100%',
            duration: 1.1,
            ease: SALIDA,
            delay: 0.06 + i * 0.08,
          });
        }
      });
    },
  });
}

/* ── 4 · Sellos: caen como un tampón ──────────────────────────────────── */
function sellos(): void {
  for (const el of todos('.stamp:not(.stamp--compact)')) {
    if (!debajo(el)) continue;
    gsap.from(el, {
      scale: 1.7,
      autoAlpha: 0,
      duration: 0.24,
      ease: 'power3.in',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      onComplete: () => sonar('sello'),
    });
  }
}

/* ── 5 · Placas del marcador: el rotulador pasa de izquierda a derecha ── */
function placas(): void {
  for (const el of todos('.mark-plate')) {
    if (!debajo(el)) continue;
    gsap.from(el, {
      clipPath: 'inset(0% 100% 0% 0%)',
      duration: 0.8,
      ease: VAIVEN,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  }
}

/* ── 6 · La frase del propósito se «enciende» palabra a palabra ───────── */
function proposito(): void {
  const el = document.querySelector<HTMLElement>('.purpose__statement');
  if (!el || !debajo(el)) return;
  SplitText.create(el, {
    type: 'words',
    aria: 'none',
    autoSplit: true,
    onSplit: (s) =>
      gsap.fromTo(
        s.words,
        { opacity: 0.18 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.1,
          scrollTrigger: { trigger: el, start: 'top 82%', end: 'center 52%', scrub: 0.6 },
        },
      ),
  });
}

/* ── 7 · El rótulo del pie: letras que suben con el scroll ────────────── */
function rotuloPie(): void {
  const el = document.querySelector<HTMLElement>('.site-footer__poster');
  const pie = document.querySelector('.site-footer');
  if (!el || !pie || !debajo(el)) return;
  SplitText.create(el, {
    type: 'chars',
    aria: 'none',
    onSplit: (s) =>
      gsap.from(s.chars, {
        yPercent: 105,
        ease: 'none',
        stagger: { each: 0.12, from: 'center' },
        scrollTrigger: { trigger: pie, start: 'top 85%', end: 'bottom bottom', scrub: 0.8 },
      }),
  });
}

/* ── 8 · Referencias que se «descifran» (CEFA-2027-003, 003…) ────────── */
function descifrar(el: HTMLElement, duracion = 1): void {
  const texto = el.dataset['texto'] ?? el.textContent?.trim() ?? '';
  el.dataset['texto'] = texto;
  gsap.to(el, {
    duration: duracion,
    scrambleText: { text: texto, chars: '0123456789', speed: 0.7, revealDelay: 0.15 },
    ease: 'none',
  });
}

function referencias(): void {
  for (const el of todos('.sheet__ref')) {
    if (debajo(el)) {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 85%',
        once: true,
        onEnter: () => descifrar(el, 1.3),
      });
    }
  }
  /* Al pasar por un comunicado, su número se vuelve a imprimir. */
  for (const fila of todos('.st-row__link')) {
    const num = fila.querySelector<HTMLElement>('.st-row__num');
    if (num) fila.addEventListener('pointerenter', () => descifrar(num, 0.5));
  }
}

/* ── 9 · Botones con imán (solo ratón) ────────────────────────────────── */
function imanes(): void {
  if (!matchMedia('(pointer: fine)').matches) return;
  for (const el of todos('.btn--solid, .lang-switch, .sound-toggle')) {
    const x = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - (r.left + r.width / 2)) * 0.28);
      y((e.clientY - (r.top + r.height / 2)) * 0.36);
    });
    el.addEventListener('pointerleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.45)' });
    });
  }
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

  ScrollTrigger.refresh();
  /* El filtro del calendario cambia la altura de la página. */
  document.addEventListener('click', (e) => {
    if ((e.target as Element | null)?.closest('[data-cal-filter]')) {
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }
  });
}
