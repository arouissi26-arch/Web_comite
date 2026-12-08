/**
 * Acceso tipado a la colección `comunicats`.
 *
 * Regla editorial: el número es la referencia y nunca cambia. Cada idioma tiene
 * su entrada, agrupadas por `group`. Si falta la traducción, se sirve el
 * catalán con aviso visible.
 */
import { getCollection, type CollectionEntry } from "astro:content";
import type { Lang } from "@/i18n/ui";

export type ComunicatEntry = CollectionEntry<"comunicats">;

export interface Comunicat {
  id: string;
  number: number;
  year: number;
  /** «003/2026-27»: la referencia oficial completa. */
  reference: string;
  title: string;
  publishedAt: string;
  signedBy: string;
  changes: { version: number; at: string; note: string }[];
  pdf?: string | undefined;
  lang: Lang;
  untranslated: boolean;
  example: boolean;
  /** Cuerpo Markdown ya renderizado por la página. */
  body?: string | undefined;
}

export function reference(number: number, year: number): string {
  const nn = String(number).padStart(3, "0");
  const yy = String(year % 100).padStart(2, "0");
  return `${nn}/${year}-${String((year + 1) % 100).padStart(2, "0")} · curs ${yy}-${String((year + 1) % 100).padStart(2, "0")}`;
}

export function toComunicat(e: ComunicatEntry, lang: Lang): Comunicat {
  return {
    id: e.id,
    number: e.data.number,
    year: e.data.year,
    reference: `${String(e.data.number).padStart(3, "0")}/${e.data.year}`,
    title: e.data.title,
    publishedAt: e.data.publishedAt,
    signedBy: e.data.signedBy,
    changes: [...e.data.changes].sort((a, b) => a.version - b.version),
    pdf: e.data.pdf,
    lang: e.data.lang as Lang,
    untranslated: e.data.lang !== lang,
    example: e.data.example,
  };
}

/** Índice completo descendente (el último comunicado primero). */
export async function getComunicats(lang: Lang): Promise<Comunicat[]> {
  const all = await getCollection("comunicats");
  const byGroup = new Map<string, ComunicatEntry[]>();
  for (const e of all) {
    const list = byGroup.get(e.data.group) ?? [];
    list.push(e);
    byGroup.set(e.data.group, list);
  }
  const out: Comunicat[] = [];
  for (const [, list] of byGroup) {
    const exact = list.find((e) => e.data.lang === lang);
    const chosen = exact ?? list.find((e) => e.data.lang === "ca") ?? list[0];
    if (chosen) out.push(toComunicat(chosen, lang));
  }
  return out.sort((a, b) => b.number - a.number);
}

export async function getComunicat(number: number, lang: Lang): Promise<Comunicat | undefined> {
  const list = await getComunicats(lang);
  return list.find((c) => c.number === number);
}

/** Número más alto publicado: es el que se enseña en el sumario del home. */
export async function lastComunicat(lang: Lang): Promise<Comunicat | undefined> {
  return (await getComunicats(lang))[0];
}
