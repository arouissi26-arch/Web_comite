/**
 * sonido.ts — sonido de la interfaz, SINTETIZADO y OPCIONAL.
 *
 * REGLAS
 *  · Apagado por defecto. Solo suena si la persona pulsa «So» (y el navegador
 *    exige además un gesto para arrancar el audio: nunca hay autoplay).
 *  · Ningún archivo de audio: todo se genera con WebAudio (osciladores y
 *    ruido). Cero descargas, cero derechos de terceros.
 *  · La preferencia se guarda en `localStorage` («cefa_so»), solo porque la
 *    persona la ha pedido. No viaja a ningún servidor. Consta en la política.
 *  · Volumen bajo y sonidos cortos (< 0,5 s): es una textura, no una banda.
 */

export type Sonido = 'tic' | 'sello' | 'barrido' | 'flap';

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

function asegurarContexto(): void {
  if (!ctx) {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    ctx = new Ctx();
    salida = ctx.createGain();
    salida.gain.value = 0.42;
    salida.connect(ctx.destination);
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

/** Envolvente percusiva: sube en 2 ms y cae exponencialmente. */
function env(g: GainNode, t: number, pico: number, caida: number): void {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(pico, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + caida);
}

function fuenteRuido(c: AudioContext): AudioBufferSourceNode {
  const s = c.createBufferSource();
  s.buffer = ruido;
  return s;
}

function tic(c: AudioContext, out: AudioNode, t: number): void {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(2600 + Math.random() * 500, t);
  env(g, t, 0.05, 0.035);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.05);
}

function sello(c: AudioContext, out: AudioNode, t: number): void {
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(95, t);
  o.frequency.exponentialRampToValueAtTime(48, t + 0.18);
  env(g, t, 0.55, 0.28);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.3);
  const n = fuenteRuido(c);
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 1100;
  const gn = c.createGain();
  env(gn, t, 0.35, 0.09);
  n.connect(f).connect(gn).connect(out);
  n.start(t);
  n.stop(t + 0.12);
}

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
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
  n.connect(f).connect(g).connect(out);
  n.start(t);
  n.stop(t + 0.55);
}

function flap(c: AudioContext, out: AudioNode, t: number): void {
  for (let i = 0; i < 6; i++) {
    const at = t + i * 0.032;
    const n = fuenteRuido(c);
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1800;
    const g = c.createGain();
    env(g, at, 0.22, 0.02);
    n.connect(f).connect(g).connect(out);
    n.start(at);
    n.stop(at + 0.03);
  }
}

const SINTES: Record<Sonido, (c: AudioContext, out: AudioNode, t: number) => void> = {
  tic,
  sello,
  barrido,
  flap,
};

/** Suena SOLO si está activado y el navegador ya dejó arrancar el audio. */
export function sonar(nombre: Sonido): void {
  if (!activo || !ctx || !salida || ctx.state !== 'running') return;
  SINTES[nombre](ctx, salida, ctx.currentTime + 0.005);
}

function pintar(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]')) {
    b.hidden = false;
    b.setAttribute('aria-pressed', String(activo));
    const estado = b.querySelector<HTMLElement>('[data-sound-state]');
    if (estado) estado.textContent = (activo ? b.dataset['on'] : b.dataset['off']) ?? '';
  }
}

export function iniciarSonido(): void {
  activo = leer();
  pintar();

  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]')) {
    b.addEventListener('click', () => {
      activo = !activo;
      guardar(activo);
      if (activo) asegurarContexto();
      pintar();
      /* Confirmación audible al encender: el propio clic es el gesto. */
      if (activo) setTimeout(() => sonar('barrido'), 30);
    });
  }

  /* Con la preferencia guardada, el audio arranca con el primer gesto. */
  if (activo) {
    const desbloquear = (): void => asegurarContexto();
    addEventListener('pointerdown', desbloquear, { once: true, capture: true });
    addEventListener('keydown', desbloquear, { once: true, capture: true });
  }

  /* Tic al pasar por encima de algo pulsable (solo ratón). */
  if (matchMedia('(pointer: fine)').matches) {
    let ultimo: Element | null = null;
    let tiempo = 0;
    document.addEventListener('pointerover', (e) => {
      const el = (e.target as Element | null)?.closest('a, button, summary');
      if (!el || el === ultimo) return;
      ultimo = el;
      const ahora = performance.now();
      if (ahora - tiempo < 70) return;
      tiempo = ahora;
      sonar('tic');
    });
  }

  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest('[data-cal-filter], .btn, .lang-switch');
    if (!el || el.matches('[data-sound-toggle]')) return;
    sonar(el.matches('[data-cal-filter]') ? 'flap' : 'sello');
  });
}
