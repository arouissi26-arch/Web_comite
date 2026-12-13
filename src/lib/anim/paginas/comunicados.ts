/**
 * Índice de comunicados — el archivo.
 *
 *  1. El carril de cada año (el filete que abre su lista) se dibuja de
 *     izquierda a derecha cuando el año asoma por abajo.
 *  2. «El comunicat subratllat»: al pasar el ratón o llegar con el teclado a
 *     un comunicado, un filete de tinta de `--rule` recorre su base y, al
 *     salir, sigue su camino hacia la derecha. El texto no se mueve (§ 10);
 *     el fondo y la flecha siguen siendo los del CSS. El número que se
 *     descifra al pasar lo pone la capa común.
 */
import { gsap } from 'gsap';
import { type ContextoMovimiento, dibujarAlEntrar, todos } from './comun';

function subrayadoDeFila(enlace: HTMLElement, ctx: ContextoMovimiento): void {
  let linea: HTMLSpanElement | null = null;
  const crear = (): HTMLSpanElement => {
    if (linea) return linea;
    linea = document.createElement('span');
    linea.setAttribute('aria-hidden', 'true');
    const s = linea.style;
    s.position = 'absolute';
    s.pointerEvents = 'none';
    s.left = '0';
    s.right = '0';
    /* Encima del filete de la fila (el borde inferior del <li>). */
    s.bottom = 'calc(-1 * var(--hairline))';
    s.height = 'var(--rule)';
    s.backgroundColor = 'var(--ink)';
    if (getComputedStyle(enlace).position === 'static') enlace.style.position = 'relative';
    enlace.append(linea);
    gsap.set(linea, { scaleX: 0, transformOrigin: '0% 50%' });
    return linea;
  };
  const entrar = (): void => {
    const l = crear();
    gsap.killTweensOf(l);
    gsap.set(l, { transformOrigin: '0% 50%' });
    gsap.to(l, { scaleX: 1, duration: 0.5, ease: ctx.salida });
  };
  const salir = (): void => {
    const l = linea;
    if (!l) return;
    gsap.killTweensOf(l);
    if (Number(gsap.getProperty(l, 'scaleX')) > 0.99) gsap.set(l, { transformOrigin: '100% 50%' });
    gsap.to(l, { scaleX: 0, duration: 0.4, ease: ctx.vaiven });
  };
  /* Ratón y lápiz; en táctil el toque ya navega. */
  enlace.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') entrar();
  });
  enlace.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'touch' && document.activeElement !== enlace) salir();
  });
  enlace.addEventListener('focus', () => {
    if (enlace.matches(':focus-visible')) entrar();
  });
  enlace.addEventListener('blur', () => {
    if (!enlace.matches(':hover')) salir();
  });
}

export function comunicados(ctx: ContextoMovimiento): void {
  const raiz = document.querySelector<HTMLElement>('[data-anim="comunicats"]');
  if (!raiz) return;

  for (const bloque of todos('.st-year', raiz)) {
    const lista = bloque.querySelector<HTMLElement>('.st-list');
    if (lista) {
      dibujarAlEntrar(ctx, bloque, [[lista, 'top']], { inicio: 'clamp(top 84%)', duracion: 1.1 });
    }
  }

  for (const enlace of todos('.st-row__link', raiz)) subrayadoDeFila(enlace, ctx);
}
