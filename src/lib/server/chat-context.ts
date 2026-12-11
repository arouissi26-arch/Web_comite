/**
 * chat-context.ts — elige qué trozos del índice ve el modelo.
 *
 * POR QUÉ NO EMBEDDINGS
 * Traer un modelo de embeddings para buscar en 5 documentos es desproporcionado:
 * añade una dependencia, una llamada de red por pregunta y una superficie de
 * datos personales que hoy no existe. Con este volumen, una puntuación léxica
 * sobre palabras normalizadas encuentra lo mismo y es auditable línea a línea.
 *
 * POR QUÉ NO SE MANDA EL ÍNDICE ENTERO
 * Cuesta tokens, diluye la instrucción y aumenta la probabilidad de que el
 * modelo mezcle comunicados. Se envían los fragmentos con más solape y, si
 * ninguno supera el umbral, el contexto va vacío — que es una respuesta
 * legítima: «no consta».
 */

export interface IndexEntry {
  readonly sourceId: string;
  readonly kind: string;
  readonly lang: string;
  readonly title: string;
  readonly text: string;
}

/** Sin acentos, sin mayúsculas, sin signos. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Palabras vacías de los dos idiomas. Sin ellas, todo se parece a todo. */
const STOPWORDS = new Set(
  `de la el els les los las un una uns unes que què en a al amb con per por i y o u es és
   del dels als pel pels com como quan cuando on donde quin quina
   hi ho em et es sa seu seva meu meva nostre vostre aquest aquesta aquests aquestes
   este esta estos estas ese esa eso allò això aixó tot tota tots totes molt molta
   fer fet fa ser són son estar està esta tenir tinc té te ha he han hem
   vaga vagues huelga aturada aturades paro comunicat comunicats comunicado
   ccv web pàgina pagina pàgina informació informacion`
    .split(/\s+/)
    .filter((w) => w.length > 1),
);

export function tokenize(text: string): string[] {
  return normalize(text)
    .split(' ')
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

export interface ScoredEntry extends IndexEntry {
  readonly score: number;
}

/**
 * Puntúa cada entrada por solape de palabras.
 *
 * El título vale el doble que el cuerpo: «comunicat 3» debe ganar a un
 * comunicado que menciona «tres» de pasada.
 */
export function scoreEntries(
  question: string,
  entries: readonly IndexEntry[],
  lang: 'ca' | 'es',
): ScoredEntry[] {
  const words = [...new Set(tokenize(question))];
  if (words.length === 0) return [];

  return entries
    .filter((e) => e.lang === lang)
    .map((entry) => {
      const titleTokens = new Set(tokenize(entry.title));
      const bodyTokens = new Set(tokenize(entry.text));
      let score = 0;
      for (const word of words) {
        if (titleTokens.has(word)) score += 2;
        else if (bodyTokens.has(word)) score += 1;
      }
      return { ...entry, score };
    })
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score || a.sourceId.localeCompare(b.sourceId));
}

export const MAX_ENTRIES = 3;
/** Por debajo de esto el solape es ruido, no relevancia. */
export const MIN_SCORE = 2;

/** Devuelve el contexto listo para el prompt, con los `sourceId` delante. */
export function selectContext(
  question: string,
  entries: readonly IndexEntry[],
  lang: 'ca' | 'es',
): string {
  const best = scoreEntries(question, entries, lang)
    .filter((e) => e.score >= MIN_SCORE)
    .slice(0, MAX_ENTRIES);

  if (best.length === 0) return '';

  return best.map((e) => `[${e.sourceId}] ${e.title}\n${e.text}`).join('\n\n');
}
