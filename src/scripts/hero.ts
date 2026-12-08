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

  const tick = () => {
    const state = computeHeroState(new Date(), data.vagues, { recentWindowDays: 30 });
    paint(state);
    updateBar(state);
  };

  tick();
  // 60 s: la resolución que se muestra. Se alinea al minuto para que el
  // primer cambio ocurra cuando toca y no 59 s después de cargar.
  const delay = 60_000 - (Date.now() % 60_000);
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
