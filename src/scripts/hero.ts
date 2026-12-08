/**
 * Isla del hero — cuenta atrás y barra de estado. TypeScript puro.
 *
 * Por qué no Preact: aquí no hay árbol que reconciliar. Son tres lecturas de
 * `dataset` y tres `textContent` cada 60 s. Un runtime de framework (Preact
 * mínimo ≈ 4 KB gzip) pagaría por nada; un `<script>` de Astro se hidrata
 * solo si el elemento existe y se queda en ~0,7 KB. Mismo criterio para el
 * mapa (Leaflet ya trae su propio DOM) y el chat (una lista que solo crece).
 *
 * Reglas:
 * - Nada de aria-live por tick: el texto accesible se actualiza, pero el
 *   lector no se interrumpe cada minuto.
 * - Sin segundos: la cuenta atrás se recalcula en minutos.
 * - El número final está en el HTML (SSR). Esta isla solo lo **mantiene**.
 * - `prefers-reduced-motion` no afecta: no hay movimiento, solo texto.
 */
import {
  computeHeroState,
  figureFor,
  countdownSentence,
  type VagaInput,
  type HeroState,
} from "../lib/hero-state";

interface Data {
  vagues: VagaInput[];
  /**
   * Instante con el que la página calculó el estado, en ISO. `null`/ausente
   * = usar el reloj real. La home lo emite siempre; las páginas de simulación
   * emiten su instante fijo, y así la isla sigue contando desde ahí en vez de
   * saltar a la fecha real en el primer tick.
   */
  now?: string | null;
}

function read(): Data | null {
  const el = document.querySelector<HTMLElement>("[data-hero-data]");
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as Data;
  } catch {
    return null;
  }
}

/** Pinta la cifra / unidad / frase accesible de un cartel ya renderizado. */
function paint(state: HeroState) {
  const poster = document.querySelector<HTMLElement>(".poster[data-live]");
  if (!poster) return;

  const fig = poster.querySelector<HTMLElement>('[data-ccv="figure"]');
  const unit = poster.querySelector<HTMLElement>('[data-ccv="unit"]');
  const accessible = poster.querySelector<HTMLElement>('[data-ccv="accessible"]');

  if ((state.kind === "programada" || state.kind === "urgent") && fig) {
    const f = figureFor(state.countdown);
    if (fig.textContent !== f.figure) fig.textContent = f.figure;
    fig.style.setProperty("--num-chars", String(Math.max(f.figure.length, 2)));
    fig.classList.toggle("poster__num--long", f.figure.length > 3);
    if (unit) {
      const label = f.unit === "dies" ? "dies" : "h";
      if (unit.textContent?.trim() !== label) unit.textContent = label;
    }
    if (accessible) {
      const lang = (document.documentElement.lang === "es" ? "es" : "ca") as "ca" | "es";
      accessible.textContent = countdownSentence(state.countdown, lang);
    }
  }
}

function startCountdown(data: Data) {
  const poster = document.querySelector<HTMLElement>(".poster[data-live]");
  if (!poster) return;

  /* Origen de la cuenta.
     - `data.now` con valor (páginas de simulación): se cuenta desde ESE
       instante más el tiempo que la pestaña lleva abierta; si no, el primer
       tick sustituiría el estado fijo por el real y la simulación mentiría.
     - `data.now` nulo (home real): se cuenta desde el reloj del navegador.
       El HTML se prerenderizó el día del build; un sitio estático publicado
       hace días tiene que corregir esa cifra en cuanto corre este script. */
  const startedAt = performance.now();
  const originMs = data.now ? Date.parse(data.now) : NaN;
  const referenceNow = () =>
    Number.isFinite(originMs) ? new Date(originMs + (performance.now() - startedAt)) : new Date();

  const tick = () => {
    const state = computeHeroState(referenceNow(), data.vagues, { recentWindowDays: 30 });
    paint(state);
    updateBar(state);
  };

  tick();
  // 60 s: la resolución que se muestra. Se alinea al minuto para que el
  // primer cambio ocurra cuando toca y no 59 s después de cargar.
  const delay = 60_000 - (referenceNow().getTime() % 60_000);
  window.setTimeout(() => {
    tick();
    window.setInterval(tick, 60_000);
  }, delay);
}

/** Barra compacta: aparece cuando el cartel sale por arriba. */
function updateBar(state: HeroState) {
  const bar = document.querySelector<HTMLElement>("[data-status-bar]");
  if (!bar) return;
  const num = bar.querySelector<HTMLElement>('[data-bar="figure"]');
  const label = bar.querySelector<HTMLElement>('[data-bar="label"]');

  if (state.kind === "programada" || state.kind === "urgent") {
    const f = figureFor(state.countdown);
    if (num) num.textContent = f.figure;
    if (label) label.textContent = f.unit === "dies" ? "dies" : "h";
  }
}

function startStatusBar() {
  const poster = document.querySelector<HTMLElement>(".poster[data-live]");
  const bar = document.querySelector<HTMLElement>("[data-status-bar]");
  if (!poster || !bar) return;

  // IntersectionObserver, no scroll: menos trabajo en el hilo principal.
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      const hidden = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      bar.toggleAttribute("data-visible", hidden);
      bar.setAttribute("aria-hidden", hidden ? "false" : "true");
    },
    { rootMargin: "0px", threshold: 0 },
  );
  io.observe(poster);
}

const data = read();
if (data) {
  startCountdown(data);
  startStatusBar();
}
