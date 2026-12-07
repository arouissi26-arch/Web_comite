/**
 * simulation.ts — resolución del estado del hero, con simulación.
 *
 * Existe para que la home y el layout NO calculen por su cuenta: hay una
 * sola función que decide el estado (y por tanto el banner y la barra de
 * estado dicen lo mismo que el cartel).
 *
 * Dos disparadores, ambos inofensivos fuera de desarrollo:
 *   - `CCV_SIM_STATE=urgent|curs|sense` al arrancar `astro dev`
 *     (sirve para capturar pantallas de estados que hoy no ocurren);
 *   - `?simula=urgent|curs|sense` en la URL, cuando el servidor de
 *     desarrollo conserva la query.
 * En un build estático `import.meta.env.DEV` es false y ambas vías
 * devuelven null: la web publicada no puede fabricar urgencia falsa.
 */
import { computeHeroState, type HeroState, type VagaLike } from "./hero-state";

const HOUR = 3_600_000;

export type Simulation = "urgent" | "curs" | "sense" | null;

/** Valor de simulación válido, o null. Nunca lanza. */
export function readSimulation(url: URL): Simulation {
  // Sin dev no hay simulación: en un build estático cada página se genera
  // una vez y ni la query ni la variable de entorno llegan al HTML.
  if (!import.meta.env.DEV) return null;
  const raw =
    import.meta.env.CCV_SIM_STATE ?? url.searchParams.get("simula") ?? null;
  return raw === "urgent" || raw === "curs" || raw === "sense" ? raw : null;
}

/**
 * Estado del cartel para un instante dado.
 * `vagues` debe venir ordenado por fecha ascendente.
 */
export function resolveHeroState(
  now: Date,
  vagues: readonly VagaLike[],
  simulation: Simulation,
): HeroState {
  if (simulation === "sense") {
    return { kind: "sense_convocatoria", lastUpdated: now.toISOString() };
  }
  // Se simula sobre la próxima convocatoria futura, no sobre vagues[0]:
  // el archivo puede empezar por una vaga ya pasada y el cartel simulado
  // saldría con una fecha vieja.
  const upcoming = vagues
    .filter((v) => Date.parse(v.startsAt) > now.getTime() && v.state !== "cancelada")
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];
  if (simulation === "urgent" && upcoming) {
    return computeHeroState(new Date(Date.parse(upcoming.startsAt) - 20 * HOUR), vagues);
  }
  if (simulation === "curs" && upcoming) {
    return computeHeroState(new Date(upcoming.startsAt), vagues);
  }
  return computeHeroState(now, vagues);
}
