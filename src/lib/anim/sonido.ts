/**
 * sonido.ts — sonido de la interfaz, SINTETIZADO y OPCIONAL.
 *
 * REGLAS
 *  · Apagado por defecto. Solo suena si la persona pulsa «So» (y el navegador
 *    exige además un gesto para arrancar el audio: nunca hay autoplay).
 *  · Ningún `AudioContext` se crea ni se reanuda fuera de un gesto real
 *    (`navigator.userActivation.isActive`). Con la preferencia guardada, el
 *    audio espera al primer clic o tecla de la página.
 *  · Ningún archivo de audio: todo se genera con WebAudio (osciladores y
 *    ruido). Cero descargas, cero derechos de terceros.
 *  · La preferencia se guarda en `localStorage` («cefa_so»), solo porque la
 *    persona la ha pedido. No viaja a ningún servidor. Consta en la política.
 *  · Volumen bajo y sonidos cortos (< 0,5 s): es una textura, no una banda.
 */

export type Sonido = 'tic' | 'sello' | 'barrido' | 'flap' | 'pagina';

const CLAVE = 'cefa_so';
let ctx: AudioContext | null = null;
let salida: GainNode | null = null;
let ruido: AudioBuffer | null = null;
let activo = false;

function leer(): boolean {
  try {
    return localStorage.getItem(CLAVE) === '1';
  } catch {
    return false;
  }
}

function guardar(v: boolean): void {
  try {
    if (v) localStorage.setItem(CLAVE, '1');
    else localStorage.removeItem(CLAVE);
  } catch {
    /* Modo privado estricto: se usa sin recordar. */
  }
}

/** ¿Estamos dentro de un gesto? Sin la API, se confía en el llamador. */
const enGesto = (): boolean => navigator.userActivation?.isActive ?? true;

/** Crea o reanuda el audio. SOLO se llama desde un gesto. */
function asegurarContexto(): Promise<void> {
  if (!ctx) {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return Promise.resolve();
    ctx = new Ctx();
    salida = ctx.createGain();
    salida.gain.value = 0.42;
    salida.connect(ctx.destination);
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return ctx.state === 'running' ? Promise.resolve() : ctx.resume().catch(() => {});
}

/** Envolvente percusiva: sube en `ataque` y cae exponencialmente. */
function env(g: GainNode, t: number, pico: number, caida: number, ataque = 0.002): void {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(pico, t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + caida);
}

function fuenteRuido(c: AudioContext): AudioBufferSourceNode {
  const s = c.createBufferSource();
  s.buffer = ruido;
  return s;
}

/** Cada sonido lee un trozo distinto del ruido: no suenan clonados. */
const trozo = (): number => Math.random() * 0.5;

/** Tic de paso del ratón: un golpecito de madera, no un pitido. */
function tic(c: AudioContext, out: AudioNode, t: number): void {
  const o = c.createOscillator();
  const g = c.createGain();
  const f = c.createBiquadFilter();
  o.type = 'triangle';
  o.frequency.setValueAtTime(1500 + Math.random() * 260, t);
  o.frequency.exponentialRampToValueAtTime(900, t + 0.03);
  f.type = 'lowpass';
  f.frequency.value = 2400;
  env(g, t, 0.028, 0.032);
  o.connect(f).connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.04);
}

/** Tampón: golpe grave + un poco de papel. */
function sello(c: AudioContext, out: AudioNode, t: number): void {
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(52, t + 0.16);
  env(g, t, 0.4, 0.22);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.24);
  const n = fuenteRuido(c);
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 1300;
  const gn = c.createGain();
  env(gn, t, 0.22, 0.07);
  n.connect(f).connect(gn).connect(out);
  n.start(t, trozo());
  n.stop(t + 0.09);
}

/** Confirmación al encender: un rotulador que pasa. */
function barrido(c: AudioContext, out: AudioNode, t: number): void {
  const n = fuenteRuido(c);
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 0.9;
  f.frequency.setValueAtTime(380, t);
  f.frequency.exponentialRampToValueAtTime(4200, t + 0.22);
  f.frequency.exponentialRampToValueAtTime(700, t + 0.5);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.26, t + 0.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
  n.connect(f).connect(g).connect(out);
  n.start(t, trozo());
  n.stop(t + 0.55);
}

/** Filtro del calendario: las tablillas de un panel de salidas. */
function flap(c: AudioContext, out: AudioNode, t: number): void {
  for (let i = 0; i < 6; i++) {
    const at = t + i * 0.032;
    const n = fuenteRuido(c);
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1800;
    const g = c.createGain();
    env(g, at, 0.18, 0.02);
    n.connect(f).connect(g).connect(out);
    n.start(at, trozo());
    n.stop(at + 0.03);
  }
}

/**
 * Página: papel que se pasa. Suena en la página que SE VA (el clic es el
 * gesto; la nueva todavía no tiene permiso para sonar) y dura menos que lo
 * que tarda en llegar la siguiente: no hace falta que sobreviva al cambio.
 */
function pagina(c: AudioContext, out: AudioNode, t: number): void {
  const n = fuenteRuido(c);
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 0.7;
  f.frequency.setValueAtTime(900, t);
  f.frequency.exponentialRampToValueAtTime(3200, t + 0.11);
  const g = c.createGain();
  env(g, t, 0.2, 0.15, 0.025);
  n.connect(f).connect(g).connect(out);
  n.start(t, trozo());
  n.stop(t + 0.16);
}

const SINTES: Record<Sonido, (c: AudioContext, out: AudioNode, t: number) => void> = {
  tic,
  sello,
  barrido,
  flap,
  pagina,
};

const ultimo: Partial<Record<Sonido, number>> = {};

/**
 * Suena SOLO si está activado y el navegador ya dejó arrancar el audio. Un
 * mismo sonido no se repite en menos de 60 ms (tres sellos que caen a la vez
 * son un golpe, no una ráfaga).
 */
export function sonar(nombre: Sonido): void {
  if (!activo || !ctx || !salida || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  if (t - (ultimo[nombre] ?? -1) < 0.06) return;
  ultimo[nombre] = t;
  SINTES[nombre](ctx, salida, t + 0.005);
}

function pintar(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]')) {
    b.removeAttribute('data-sound-pending');
    b.setAttribute('aria-pressed', String(activo));
    const estado = b.querySelector<HTMLElement>('[data-sound-state]');
    if (estado) estado.textContent = (activo ? b.dataset['on'] : b.dataset['off']) ?? '';
  }
}

/** Con la preferencia guardada: el audio arranca con el primer gesto real. */
function esperarGesto(): void {
  const desbloquear = (): void => {
    if (!activo || !enGesto()) return; /* p. ej. Esc: no cuenta como gesto */
    removeEventListener('pointerdown', desbloquear, true);
    removeEventListener('keydown', desbloquear, true);
    void asegurarContexto();
  };
  addEventListener('pointerdown', desbloquear, true);
  addEventListener('keydown', desbloquear, true);
}

/** Enlace a otra página de este sitio, abierto aquí mismo. */
function esPaginaPropia(a: HTMLAnchorElement, e: MouseEvent): boolean {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return false;
  const u = new URL(a.href, location.href);
  return u.origin === location.origin && u.pathname !== location.pathname;
}

export function iniciarSonido(): void {
  activo = leer();
  pintar();

  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]')) {
    b.addEventListener('click', () => {
      activo = !activo;
      guardar(activo);
      pintar();
      if (activo) {
        /* El propio clic es el gesto: confirmación audible al encender. */
        void asegurarContexto().then(() => sonar('barrido'));
      } else {
        void ctx?.suspend().catch(() => {});
      }
    });
  }

  if (activo) esperarGesto();
  /* Vuelta desde la caché de atrás/adelante: el audio quedó congelado. */
  addEventListener('pageshow', (e) => {
    if (e.persisted && activo && ctx?.state !== 'running') esperarGesto();
  });

  /* Tic al pasar por encima de algo pulsable (solo ratón). */
  if (matchMedia('(pointer: fine)').matches) {
    let ultimo: Element | null = null;
    let tiempo = 0;
    document.addEventListener('pointerover', (e) => {
      const el = (e.target as Element | null)?.closest('a, button, summary');
      if (!el || el === ultimo) return;
      ultimo = el;
      const ahora = performance.now();
      if (ahora - tiempo < 90) return;
      tiempo = ahora;
      sonar('tic');
    });
  }

  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest(
      'a[href], [data-cal-filter], .btn, .lang-switch',
    );
    if (!el || el.matches('[data-sound-toggle]')) return;
    if (el.matches('[data-cal-filter]')) sonar('flap');
    else if (el instanceof HTMLAnchorElement && esPaginaPropia(el, e)) sonar('pagina');
    else if (el.matches('.btn')) sonar('sello');
  });
}
