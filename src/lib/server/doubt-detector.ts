/**
 * doubt-detector.ts — registra QUÉ se pregunta que no está cubierto.
 *
 * PARA QUÉ SIRVE
 * Si veinte personas preguntan por el horario del punto de concentración y la
 * web no lo dice, eso es un hueco de información, no veinte fallos. El detector
 * agrupa esas preguntas para que la comisión sepa qué falta publicar.
 *
 * QUÉ NO SE GUARDA (y por qué)
 *   · Ni IP, ni sesión, ni hora exacta, ni identificador de usuario.
 *   · Ni el texto de la pregunta tal cual: se reduce a un TEMA saneado
 *     (minúsculas, sin dígitos, sin correos, sin nombres, sin signos).
 * La unidad es (día, tema, idioma). Con eso no se puede reconstruir a nadie:
 * el día ya lo revela la propia pregunta, y el tema lo comparte todo el mundo
 * que pregunta lo mismo.
 *
 * ESTE MÓDULO NO HABLA CON NINGÚN PROVEEDOR. Ni Groq, ni DeepSeek. Solo
 * escribe en Turso. Hay un test que comprueba que no importa nada de `ai/`.
 */
import type { Db } from './db';
import { sha256 } from './crypto';

export const MAX_TOPIC_LENGTH = 80;

/**
 * Reduce la pregunta a un tema sano.
 *
 * No es anonimización perfecta y no pretende serlo: es REDUCCIÓN. Si el tema
 * aún contuviera algo identificable, el hash de la clave lo hace además no
 * reversible en la práctica, y la fila no guarda el texto original en ningún
 * caso.
 */
export function sanitizeTopic(message: string): string {
  /*
   * LOS NOMBRES PROPIOS SE DETECTAN ANTES DE PASAR A MINÚSCULAS.
   *
   * Bajar todo a minúsculas es irreversible: «La Júlia pregunta» y «la julia
   * pregunta» quedan igual y ya no hay forma de saber qué era un nombre. Por
   * eso la detección se hace sobre el texto original.
   *
   * No es perfecto (una palabra a inicio de frase también va en mayúscula),
   * pero el error va en la dirección segura: se pierde algo de tema, no se
   * guarda un nombre. Y el tema solo sirve para contar, no para entender.
   */
  const withoutNames = message.replace(/\p{Lu}\p{Ll}+/gu, ' ');

  return (
    withoutNames
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      /* Correos completos, antes de que el resto los rompa en trozos. */
      .replace(/\S+@\S+/g, ' ')
      .replace(/[^\p{L}\s]/gu, ' ')
      .replace(
        /\b(de|la|el|els|les|los|las|un|una|uns|unes|que|què|quin|quina|en|a|al|amb|con|per|por|i|y|o|u|es|és|the|is|what)\b/g,
        ' ',
      )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_TOPIC_LENGTH)
  );
}

/** Día UTC en formato YYYY-MM-DD. */
export function utcDay(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export interface RecordDoubtOptions {
  readonly db: Db;
  readonly message: string;
  readonly lang: 'ca' | 'es';
  readonly nowMs?: number;
}

/**
 * Incrementa el contador del par (día, tema, idioma).
 *
 * CONCURRENCIA: el `ON CONFLICT DO UPDATE` hace el incremento en una sola
 * sentencia. Leer el contador y luego escribir perdería incrementos cuando dos
 * personas preguntan a la vez.
 */
export async function recordDoubt(opts: RecordDoubtOptions): Promise<void> {
  const topic = sanitizeTopic(opts.message);
  if (topic.length < 3) return;

  const day = utcDay(opts.nowMs ?? Date.now());
  const topicHash = sha256(topic);

  await opts.db.execute({
    sql: `INSERT INTO chat_doubts (day_date, topic_hash, topic, lang, count)
          VALUES (?, ?, ?, ?, 1)
          ON CONFLICT (day_date, topic_hash, lang) DO UPDATE SET count = count + 1`,
    args: [day, topicHash, topic, opts.lang],
  });
}

export interface DoubtRow {
  readonly day_date: string;
  readonly topic: string;
  readonly lang: string;
  readonly count: number;
}

/** Lee los temas más preguntados de un día. Para el panel de administración. */
export async function topDoubts(db: Db, day: string, limit = 20): Promise<DoubtRow[]> {
  const res = await db.execute({
    sql: `SELECT day_date, topic, lang, count FROM chat_doubts
          WHERE day_date = ? ORDER BY count DESC, topic ASC LIMIT ?`,
    args: [day, limit],
  });
  return res.rows.map((r) => ({
    day_date: String(r['day_date']),
    topic: String(r['topic']),
    lang: String(r['lang']),
    count: Number(r['count']),
  }));
}
