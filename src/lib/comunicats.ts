/**
 * COMUNICATS — accés i VALIDACIÓ EN BUILD.
 * Numeració correlativa obligatòria:1..N sense buits ni duplicats.
 * Si falla, el build falla (cap comunicat surt publicat amb forat).
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { SITE } from '../config/site';

export type ComunicatEntry = CollectionEntry<'comunicats'>;

/** Ordena per número i comprova correlativitat. Llença Error amb detall. */
export function validarNumeracio(entries: ComunicatEntry[]): ComunicatEntry[] {
  const nums = entries.map((e) => e.data.num);
  const duplicats = nums.filter((n, i) => nums.indexOf(n) !== i);
  if (duplicats.length > 0) {
    throw new Error(
      `Comunicats: número duplicat (${[...new Set(duplicats)].join(', ')}). ` +
        `Cada comunicat té un número únic i correlatiu.`,
    );
  }
  const ordenats = [...entries].sort((a, b) => a.data.num - b.data.num);
  ordenats.forEach((e, i) => {
    const esperat = i + 1;
    if (e.data.num !== esperat) {
      throw new Error(
        `Comunicats: numeració no correlativa. S'esperava ${String(esperat).padStart(3, '0')} ` +
          `i s'ha trobat ${String(e.data.num).padStart(3, '0')} (${e.id}). ` +
        `Sense buits ni duplicats: la numeració és oficial.`,
      );
    }
  });
  return ordenats;
}

/** Tots els comunicats validats, ordre oficial (001 primer). */
export async function getComunicats(): Promise<ComunicatEntry[]> {
  const all = await getCollection('comunicats');
  return validarNumeracio(all);
}

/** El darrer publicat (número més alt). */
export async function getUltimComunicat(): Promise<ComunicatEntry | null> {
  const list = await getComunicats();
  return list[list.length - 1] ?? null;
}

/** Hi ha contingut example:true en alguna col·lecció? (avís + build estricte) */
export async function hasExampleContent(): Promise<boolean> {
  const [vagues, comunicats] = await Promise.all([
    getCollection('vagues'),
    getCollection('comunicats'),
  ]);
  return [...vagues, ...comunicats].some((e) => e.data.example === true);
}

/**
 * Bloqueig de producció: amb CCV_STRICT=1, cap example:true pot arribar al build.
 * Cridar-ho des de les pàgines (es crida un cop per pàgina; és barat).
 */
export async function assertNoExamplesInStrict(): Promise<void> {
  if (!SITE.strictExamples) return;
  if (await hasExampleContent()) {
    throw new Error(
      'CCV_STRICT=1: queden entrades amb example:true. ' +
        'Treure les dades d\'exemple (o desactivar CCV_STRICT) abans de publicar.',
    );
  }
}
