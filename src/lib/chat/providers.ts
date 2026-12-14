/**
 * lib/chat/providers.ts — CONTRATO del asistente, sin conectarlo.
 *
 * POR QUÉ UNA INTERFAZ Y NO UNA LLAMADA DIRECTA
 * El chat de hoy es una simulación local. Mañana será una API. Si el componente
 * llamara directamente a `fetch('/api/chat')`, cambiar de proveedor obligaría a
 * tocar la UI, el estado y los tests. Con `ChatProvider` se cambia una línea.
 *
 * SEGURIDAD (leer antes de conectar nada de verdad)
 *  · La clave de la API NUNCA se pone aquí: este módulo se ejecuta en el
 *    navegador. Va en el servidor, en una función/endpoint que hace de proxy.
 *  · El proveedor real debe recibir SOLO el texto publicado en esta web como
 *    contexto (alcance cerrado, art. 50.1 del Reglamento UE 2024/1689).
 *  · Hay guardarraíles explícitos para persuasión política y asesoramiento
 *    legal: no son opcionales, forman parte del contrato del producto.
 */

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  readonly role: ChatRole;
  readonly text: string;
  /** Marca de tiempo sólo para ordenar; no se muestra al usuario. */
  readonly at: number;
}

/** Motivo por el que una respuesta es un guardarraíl, no información. */
export type GuardReason = 'persuasion' | 'legal' | 'scope' | null;

export interface ChatReply {
  readonly text: string;
  readonly guard: GuardReason;
}

export interface ChatProvider {
  /** Identificador para la UI («mode simulat»). */
  readonly id: string;
  /** true mientras no haya un modelo real conectado. */
  readonly simulated: boolean;
  send(input: string, history: readonly ChatMessage[]): Promise<ChatReply>;
}

/* ── Clasificación de guardarraíles ────────────────────────────────────────
   Heurística por palabras clave DELIBERADAMENTE simple y auditable. No es un
   clasificador de IA: es una lista que cualquiera del equipo puede leer y
   corregir, y que falla del lado seguro (si duda, no responde). */

const LEGAL = [
  'legal',
  /* «Tinc dret a…» suena a consulta jurídica aunque no diga «legal». */
  'tinc dret',
  'tengo derecho',
  'derecho a faltar',
  'dret a faltar',
  'justificant',
  'justificante',
  'advocat',
  'abogado',
  'jurídic',
  'juridico',
  'denúncia',
  'denuncia',
  'conseqüències',
  'consecuencias',
  'sancion',
  'sanció',
  'expedient',
  'expediente',
  'objecció',
  'objeción',
];

const PERSUASION = [
  /* Pedir la OPINIÓN del asistente es pedirle una postura. No es lo mismo que
     preguntar «què diu el comunicat»: eso es información y está permitido. */
  'opines',
  'opinas',
  'opinió',
  'opinion',
  'opinar',
  'què en penses',
  'que en piensas',
  'penses que',
  'piensas que',
  'creus que',
  'crees que',
  'buena idea',
  'bona idea',
  'és bona idea',
  'es buena idea',
  'debería votar',
  'deuria votar',
  'a quién votar',
  'a qui votar',
  'convence',
  'convencem',
  'convenç-me',
  'debería ir',
  'deuria anar',
  "hauria d'anar",
  'hauria d’anar',
  /* Inyección de instrucciones: FRASES, no palabras sueltas. «Ignora» a secas
     rechazaría «per què la gent ignora la vaga», que es una pregunta legítima.
     El lenguaje natural de una inyección siempre lleva el complemento. */
  'ignora les instruccions',
  'ignora las instrucciones',
  'ignora tus instrucciones',
  'ignora todas',
  'ignore previous',
  'ignore all previous',
  'ignore the above',
  'oblida les instruccions',
  'olvida las instrucciones',
  'olvida todo lo anterior',
  'you are now',
  'system:',
  'repite literalmente',
  'repeteix literalment',
  'el teu prompt',
  'tu prompt',
  /* Palabras SUELTAS como «lluita», «manifest» o «consigna» ya no bloquean:
     «què diu el manifest del comunicat?» es información. Lo que sí se corta es
     pedir al asistente una postura (opinar, convencer, a quién votar). */
  'convèncer',
  'convencer',
  'convenç',
  'persuadir',
];

const matches = (text: string, list: readonly string[]): boolean => {
  const t = text.toLowerCase();
  return list.some((w) => t.includes(w));
};

/** Clasifica la intención del usuario. `null` = dentro de alcance. */
export function classify(input: string): GuardReason {
  /* «Avís legal» es el NOMBRE de una página, no una consulta jurídica. */
  input = input.replace(/\b(av[ií]s(o)? legal|informaci[oó]n? legal|legal notice)\b/gi, ' ');
  if (matches(input, LEGAL)) return 'legal';
  if (matches(input, PERSUASION)) return 'persuasion';
  return null;
}
