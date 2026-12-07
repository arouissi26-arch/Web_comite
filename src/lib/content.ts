/**
 * content.ts — capa de datos entre Content Collections y los componentes.
 *
 * Motivo de existir: las páginas no deben conocer la forma exacta de las
 * entradas de colección (ni el id de archivo, ni el tipo de fecha). Aquí
 * se normaliza todo a objetos planos y serializables, listos para:
 *  - renderizar en servidor,
 *  - viajar a una isla como props (sin Date: se envía ISO).
 *
 * Todo lo que sale de aquí está ordenado y tipado.
 */
import { getCollection } from "astro:content";
import type { HeroState, VagaLike } from "./hero-state";
import type { StrikeState } from "../design/strike-state";
import { readSimulation, resolveHeroState } from "./simulation";
import type { Lang } from "../i18n";

export interface LocalizedText {
  ca: string;
  es?: string;
}

export interface StrikePoint {
  name: LocalizedText;
  address?: LocalizedText;
  lat: number;
  lng: number;
  time?: string;
  note?: LocalizedText;
}

export interface Vaga {
  id: string;
  title: LocalizedText;
  convocant: string;
  convocantsAddicionals: string[];
  state: StrikeState;
  startsAt: string;
  endsAt?: string;
  causes: LocalizedText[];
  points: StrikePoint[];
  releaseNumber?: number;
  centreRequirements: { status: "pending" | "published"; text?: LocalizedText };
  example: boolean;
  updatedAt: string;
}

export interface Change {
  date: string;
  note: LocalizedText;
}

export interface Release {
  number: number;
  year: number;
  slug: string;
  title: LocalizedText;
  publishedAt: string;
  updatedAt?: string;
  summary: LocalizedText;
  strikeId?: string;
  canvis: Change[];
  example: boolean;
  signedBy: string;
  /** Cuerpo en Markdown (se renderiza con <Content />). */
  body: string;
}

/** Todas las convocatorias, ordenadas por fecha de inicio. */
export async function getVagues(): Promise<Vaga[]> {
  const entries = await getCollection("vagues");
  return entries
    .map((e): Vaga => {
      const data = e.data;
      const points = (data.points ?? []).map((p) => ({
        name: { ca: p.name.ca, ...(p.name.es ? { es: p.name.es } : {}) },
        ...(p.address
          ? { address: { ca: p.address.ca, ...(p.address.es ? { es: p.address.es } : {}) } }
          : {}),
        lat: p.lat,
        lng: p.lng,
        ...(p.time ? { time: p.time } : {}),
        ...(p.note
          ? { note: { ca: p.note.ca, ...(p.note.es ? { es: p.note.es } : {}) } }
          : {}),
      }));
      return {
        id: data.id,
        title: { ca: data.title.ca, ...(data.title.es ? { es: data.title.es } : {}) },
        convocant: data.convocant,
        convocantsAddicionals: data.convocantsAddicionals ?? [],
        state: data.state,
        startsAt: data.startsAt,
        ...(data.endsAt ? { endsAt: data.endsAt } : {}),
        causes: (data.causes ?? []).map((c) => ({
          ca: c.ca,
          ...(c.es ? { es: c.es } : {}),
        })),
        points,
        ...(data.releaseNumber ? { releaseNumber: data.releaseNumber } : {}),
        centreRequirements: {
          status: data.centreRequirements?.status ?? "pending",
          ...(data.centreRequirements?.text
            ? { text: data.centreRequirements.text }
            : {}),
        },
        example: data.example,
        updatedAt: data.updatedAt,
      };
    })
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

/** Forma mínima que consume la máquina de estados del hero. */
export function toVagaLike(v: Vaga, lang: "ca" | "es" = "ca"): VagaLike {
  const first = v.points[0];
  return {
    id: v.id,
    title: (lang === "es" ? v.title.es : v.title.ca) ?? v.title.ca,
    ...(first ? { place: (lang === "es" ? first.name.es : first.name.ca) ?? first.name.ca } : {}),
    state: v.state,
    startsAt: v.startsAt,
    ...(v.endsAt ? { endsAt: v.endsAt } : {}),
    convocant: v.convocant,
  };
}

/** Todos los comunicados, del más reciente al más antiguo. */
export async function getReleases(): Promise<Release[]> {
  const entries = await getCollection("comunicats");
  return entries
    .map((e): Release => ({
      number: e.data.number,
      year: e.data.year,
      slug: e.id,
      title: e.data.title,
      publishedAt: e.data.publishedAt,
      ...(e.data.updatedAt ? { updatedAt: e.data.updatedAt } : {}),
      summary: e.data.summary,
      ...(e.data.strikeId ? { strikeId: e.data.strikeId } : {}),
      canvis: e.data.canvis,
      example: e.data.example,
      signedBy: e.data.signedBy,
      body: e.body ?? "",
    }))
    .sort((a, b) => b.number - a.number);
}

/** Última actualización de todo el contenido publicado. */
export async function getLastUpdated(): Promise<string> {
  const [vagues, releases] = await Promise.all([getVagues(), getReleases()]);
  const dates = [
    ...vagues.map((v) => v.updatedAt),
    ...releases.map((r) => r.updatedAt ?? r.publishedAt),
  ].sort();
  return dates.at(-1) ?? new Date().toISOString();
}

/** Todos los puntos de concentración de convocatorias no canceladas. */
export async function getPoints(): Promise<
  (StrikePoint & { vagaId: string; vagaTitle: LocalizedText; state: StrikeState })[]
> {
  const vagues = await getVagues();
  return vagues
    .filter((v) => v.state !== "cancelada")
    .flatMap((v) =>
      v.points.map((p) => ({
        ...p,
        vagaId: v.id,
        vagaTitle: v.title,
        state: v.state,
      })),
    );
}

/**
 * Estado del cartel desde las vagas de contenido, ya en un idioma.
 * Vive aquí (y no en simulation.ts) para que `simulation.ts` siga siendo
 * puro y se pueda probar sin el runtime de `astro:content`.
 */
export { readSimulation, resolveHeroState, type Simulation } from "./simulation";

export function heroStateFor(
  lang: Lang,
  vagues: readonly Vaga[],
  url: URL,
  now = new Date(),
): HeroState {
  const likes = vagues.map((v) => toVagaLike(v, lang));
  return resolveHeroState(now, likes, readSimulation(url));
}
