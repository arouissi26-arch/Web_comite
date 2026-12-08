/**
 * Acceso tipado a la colección `vagues`.
 *
 * Un solo sitio donde se decide qué es «la vaga de este idioma». Si hay
 * traducción, manda la del idioma; si no, se devuelve la catalana y la vista
 * muestra el aviso de «no traducido» (nunca se omite en silencio).
 */
import { getCollection, type CollectionEntry } from "astro:content";
import type { Lang } from "@/i18n/ui";
import type { VagaInput } from "@/lib/hero-state";

export type VagaEntry = CollectionEntry<"vagues">;

export interface Vaga extends VagaInput {
  /** Idioma realmente mostrado. */
  shownLang: Lang;
  /** true si la entrada existe en otro idioma pero no en el pedido. */
  untranslated: boolean;
  slug: string;
  causes: string;
  source: string;
  verifiedAt: string;
  updatedAt: string;
  pointId?: string | undefined;
  example: boolean;
}

export function toVaga(e: VagaEntry, lang: Lang): Vaga {
  return {
    id: e.id,
    slug: e.data.slug,
    status: e.data.status,
    startsAt: e.data.startsAt,
    endsAt: e.data.endsAt,
    title: e.data.title,
    organiser: e.data.organiser,
    place: e.data.causes ? undefined : undefined,
    verifiedAt: e.data.verifiedAt,
    releaseNumber: e.data.releaseNumber,
    causes: e.data.causes,
    source: e.data.source,
    updatedAt: e.data.updatedAt,
    pointId: e.data.pointId,
    example: e.data.example,
    shownLang: e.data.lang as Lang,
    untranslated: e.data.lang !== lang,
  };
}

/**
 * Devuelve una vaga por `slug` en el idioma pedido. Si no está traducida,
 * devuelve la versión catalana con `untranslated: true`.
 */
export async function getVaga(slug: string, lang: Lang): Promise<Vaga | undefined> {
  const all = await getCollection("vagues");
  const same = all.filter((e) => e.data.slug === slug);
  const exact = same.find((e) => e.data.lang === lang);
  const fallback = exact ?? same.find((e) => e.data.lang === "ca") ?? same[0];
  return fallback ? toVaga(fallback, lang) : undefined;
}

/** Todas las vagas del idioma pedido, con fallback catalán y marca de traducción. */
export async function getVagues(lang: Lang): Promise<Vaga[]> {
  const all = await getCollection("vagues");
  const bySlug = new Map<string, VagaEntry[]>();
  for (const e of all) {
    const list = bySlug.get(e.data.slug) ?? [];
    list.push(e);
    bySlug.set(e.data.slug, list);
  }
  const out: Vaga[] = [];
  for (const [, list] of bySlug) {
    const exact = list.find((e) => e.data.lang === lang);
    const chosen = exact ?? list.find((e) => e.data.lang === "ca") ?? list[0];
    if (chosen) out.push(toVaga(chosen, lang));
  }
  return out.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

/** ¿Hay alguna entrada de ejemplo? Se usa para el aviso global. */
export async function hasExampleContent(): Promise<boolean> {
  const all = await getCollection("vagues");
  return all.some((e) => e.data.example);
}
