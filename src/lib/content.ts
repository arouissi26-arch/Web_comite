import { getCollection, render, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n/routes';
import { computeHeroState, type HeroState, type VagaForState } from './hero-state';

export type VagueEntry = CollectionEntry<'vagues'>;
export type ReleaseEntry = CollectionEntry<'comunicats'>;

export async function getVagues(): Promise<VagueEntry[]> {
  return getCollection('vagues');
}

export async function getReleases(): Promise<ReleaseEntry[]> {
  return getCollection('comunicats');
}

export function uniqueVagues(entries: VagueEntry[], locale: Locale): VagueEntry[] {
  const grouped = new Map<string, VagueEntry[]>();
  for (const entry of entries) {
    const group = grouped.get(entry.data.translationKey) ?? [];
    group.push(entry);
    grouped.set(entry.data.translationKey, group);
  }
  return [...grouped.values()].map((group) => group.find((entry) => entry.data.language === locale) ?? group[0]!).sort(
    (a, b) => Date.parse(a.data.startAt) - Date.parse(b.data.startAt),
  );
}

export function selectVagueTranslation(entries: VagueEntry[], key: string, locale: Locale) {
  const group = entries.filter((entry) => entry.data.translationKey === key);
  return { entry: group.find((item) => item.data.language === locale) ?? group[0], missing: !group.some((item) => item.data.language === locale) };
}

export function selectReleaseTranslation(entries: ReleaseEntry[], key: string, locale: Locale) {
  const group = entries.filter((entry) => entry.data.translationKey === key);
  return { entry: group.find((item) => item.data.language === locale) ?? group[0], missing: !group.some((item) => item.data.language === locale) };
}

export function computeCurrentState(entries: VagueEntry[], now = new Date()): HeroState {
  const unique = uniqueVagues(entries, 'ca');
  const records: VagaForState[] = unique.map((entry) => ({
    id: entry.data.translationKey,
    status: entry.data.status,
    startAt: entry.data.startAt,
    endAt: entry.data.endAt,
    updatedAt: entry.data.updatedAt,
  }));
  return computeHeroState(now, records);
}

export async function renderMarkdown(entry: VagueEntry | ReleaseEntry) {
  return render(entry);
}
