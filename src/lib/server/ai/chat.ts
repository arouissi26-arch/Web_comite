/**
 * src/lib/server/ai/chat.ts — asistente del sitio. SOLO Groq.
 *
 * POR QUÉ ESTE ARCHIVO NO IMPORTA DEEPSEEK
 * El chat recibe mensajes de menores. DeepSeek no puede verlos nunca. La forma
 * de garantizarlo no es una convención: es que este módulo no tenga ninguna
 * vía de importación hacia él. Hay un test que comprueba que el archivo no
 * menciona DeepSeek y que ningún otro módulo de chat lo importa.
 *
 * QUÉ HACE, EN ORDEN
 *  1. Kill switch: si está apagado, no se llama a nadie.
 *  2. Guardarraíles: si la pregunta pide opinión política, persuasión o
 *     asesoramiento jurídico, se responde con una negativa informativa. No
 *     llega a la IA: una negativa determinista es más fiable y más barata.
 *  3. Minimización: el texto se sanea antes de salir del servidor.
 *  4. Groq con circuit breaker: si el proveedor está caído, se deja de llamar
 *     unos minutos en lugar de acumular timeouts.
 *  5. Resultado tipado: `service_unavailable` es un estado de producto, no un
 *     error de servidor.
 */
import { chat as groqChat, type GroqDeps } from './groq';
import { classify, type GuardReason } from '../../chat/providers';
import { sanitize } from '../pii-sanitizer';
import { interpretAnswer, type AnswerOutcome } from './chat-answer';
import type { Db } from '../db';

export type ChatOutcome =
  | { readonly kind: 'answer'; readonly text: string; readonly refused: false }
  | {
      readonly kind: 'refused';
      readonly text: string;
      readonly reason: GuardReason;
      readonly refused: true;
    }
  | { readonly kind: 'service_unavailable'; readonly text: string; readonly refused: false };

/** Textos fijos. Se devuelven al cliente tal cual; no dependen del proveedor. */
export const MESSAGES = {
  unavailable: {
    ca: 'Servei no disponible.',
    es: 'Servicio no disponible.',
  },
  refused: {
    persuasion: {
      ca: 'La CEFA no dona opinions ni fa campanya: només informa del que publiquen les organitzacions convocants.',
      es: 'La CEFA no da opiniones ni hace campaña: solo informa de lo que publiquen las organizaciones convocantes.',
    },
    legal: {
      ca: 'Això és una consulta jurídica. La CEFA no pot assessorar-te: consulta el procediment del centre o una persona adulta de confiança.',
      es: 'Esto es una consulta jurídica. La CEFA no puede asesorarte: consulta el procedimiento del centro o una persona adulta de confianza.',
    },
    scope: {
      ca: 'Només puc respondre amb la informació publicada en aquesta web.',
      es: 'Solo puedo responder con la información publicada en esta web.',
    },
  },
} as const;

/* ── Circuit breaker ─────────────────────────────────────────────────────── */

/**
 * Tres fallos seguidos abren el circuito 5 minutos. Mientras está abierto no
 * se llama a Groq: se responde «servei no disponible» al instante, que es
 * mejor que 20 s de espera para un error.
 */
export interface BreakerState {
  failures: number;
  openedAt: number | null;
}

export const BREAKER_THRESHOLD = 3;
export const BREAKER_OPEN_MS = 5 * 60 * 1000;

export function breakerAllows(state: BreakerState, nowMs: number): boolean {
  if (state.openedAt === null) return true;
  return nowMs - state.openedAt >= BREAKER_OPEN_MS;
}

export function breakerFailure(state: BreakerState, nowMs: number): BreakerState {
  const failures = state.failures + 1;
  return {
    failures,
    openedAt: failures >= BREAKER_THRESHOLD ? (state.openedAt ?? nowMs) : state.openedAt,
  };
}

export function breakerSuccess(): BreakerState {
  return { failures: 0, openedAt: null };
}

/* ── Prompt del sistema ──────────────────────────────────────────────────── */

export const SYSTEM_PROMPT = `Ets l'assistent informatiu de la CEFA (Comissió d'Estudiants FEDAC Amílcar), una comissió d'estudiants de secundària. Parles amb alumnes: sigues proper, clar i amable, com un company que s'ho ha llegit tot, no com un reglament.

COM RESPONDRE
- Les dades (dates, llocs, requisits, qui convoca) surten SEMPRE del CONTEXT. No te n'inventes cap.
- Dins d'aquest límit, sigues tan útil com puguis: combina diverses parts del CONTEXT, explica-ho amb paraules simples i respon el que et demanen, no només la primera frase que hi coincideix.
- Si el CONTEXT respon només una part, respon aquesta part i digues clarament què no consta. Una resposta parcial val més que un «no ho sé».
- Si no hi ha res, digues-ho en una frase i orienta: a quina pàgina de la web mirar (calendari, comunicats, punts de concentració, registre de canvis) o a qui preguntar al centre.
- Pots explicar com funciona la web (què hi ha a cada secció, com subscriure's als avisos, el canvi d'idioma, el sistema de comunicats) i què és la CEFA i què no és.
- Entén preguntes informals, amb faltes, en català o castellà, i continua una conversa: si diuen «i quan?», «i on?», fixa't en els missatges anteriors.
- Respon en l'idioma de la pregunta, normalment en 2–4 frases; fes una llista curta només si són diversos punts. Tractes de tu.

QUÈ NO FAS (i ho dius amb naturalitat, sense sermó)
- No dones opinions polítiques, no aconselles anar-hi o no, no fas campanya.
- No dones assessorament jurídic ni interpretes normes; si cal, remet al procediment del centre o a una persona adulta de confiança.
- No inventes requisits, terminis ni procediments del centre.
- No demanes dades personals (nom, correu, telèfon, curs, grup); si te n'envien, ignora-les i no les repeteixis.
- Pots explicar què diuen les organitzacions convocants i què publica el centre, sempre atribuït («segons el comunicat…»).

SALUDAR NO ES ESTAR FORA DE LLOC.
Un «hola», «bon dia», «bones» o «gràcies» a seques NO és una pregunta fora de
tema: és una salutació, i es respon saludant i dient en una frase què pots fer
(la vaga, els comunicats, els requisits del centre, com funciona la web). No
contestis amb la negativa d'àmbit a una salutació: sembla que el xat estigui
enfadat.

CALCULAR A PARTIR D'UNA DATA SÍ ÉS RESPONDRE.
Si el CONTEXT diu una data (per exemple, la d'una convocatòria) i et pregunten
quants dies falten, quina data és o si és aviat, la resposta SURT del CONTEXT
encara que hagis de fer una resta o comparar amb avui. Posa isAnsweredByContext
a true i digues la data; pots afegir els dies que falten. El que NO has de fer
mai és inventar-te una data que no aparegui al CONTEXT.`;

export interface ConversationTurn {
  readonly role: 'user' | 'assistant';
  readonly text: string;
}

export interface ChatOptions extends GroqDeps {
  readonly message: string;
  readonly lang: 'ca' | 'es';
  /** Contexto = texto ya publicado en la web (índice de build). */
  readonly context: string;
  readonly history?: readonly ConversationTurn[];
  readonly enabled?: boolean;
  readonly breaker?: BreakerState;
  readonly nowMs?: number;
}

/**
 * Responde a un mensaje.
 * Nota: el breaker se pasa por referencia y NO se muta aquí; la función
 * devuelve el estado siguiente para que el llamante lo persista si quiere.
 */
export async function answerQuestion(opts: ChatOptions): Promise<ChatOutcome> {
  const now = opts.nowMs ?? Date.now();
  const unavailable = MESSAGES.unavailable[opts.lang];

  if (opts.enabled === false)
    return { kind: 'service_unavailable', text: unavailable, refused: false };

  /* Guardarraíles ANTES de la IA: determinista, auditable y gratis. */
  const guard = classify(opts.message);
  if (guard) {
    return {
      kind: 'refused',
      refused: true,
      reason: guard,
      text: MESSAGES.refused[guard][opts.lang],
    };
  }

  /* Minimización: la IA no necesita saber cómo se llama quien pregunta. */
  const cleaned = sanitize(opts.message, { redactNames: true });
  if (!cleaned.safe && cleaned.text.length < 8) {
    return {
      kind: 'refused',
      refused: true,
      reason: 'scope',
      text: MESSAGES.refused.scope[opts.lang],
    };
  }

  const breaker = opts.breaker ?? { failures: 0, openedAt: null };
  if (!breakerAllows(breaker, now)) {
    return { kind: 'service_unavailable', text: unavailable, refused: false };
  }

  const messages = [
    { role: 'system' as const, content: SYSTEM_PROMPT },
    { role: 'system' as const, content: `CONTEXT:\n${opts.context.slice(0, 12_000)}` },
    ...(opts.history ?? []).slice(-6).map((turn) => ({
      role: turn.role,
      content: sanitize(turn.text, { redactNames: true }).text,
    })),
    { role: 'user' as const, content: cleaned.text },
  ];

  /*
   * `groqChat` no lanza por fallos del proveedor, pero SÍ lanza si falta
   * GROQ_MODEL o GROQ_API_KEY (error de configuración). Sin este try, un .env
   * incompleto tumbaría el endpoint con un 500 en vez de mostrar el mensaje
   * «servei no disponible», que es el estado de producto previsto.
   */
  let result: Awaited<ReturnType<typeof groqChat>>;
  try {
    result = await groqChat({ messages, ...opts });
  } catch {
    return { kind: 'service_unavailable', text: unavailable, refused: false };
  }

  if (!result.ok) {
    return { kind: 'service_unavailable', text: unavailable, refused: false };
  }

  /* El modelo tampoco puede saltarse las reglas: si su respuesta menciona
     asesoría legal explícita, se sustituye por la negativa determinista. */
  const outputGuard = classify(result.text);
  if (outputGuard) {
    return {
      kind: 'refused',
      refused: true,
      reason: outputGuard,
      text: MESSAGES.refused[outputGuard][opts.lang],
    };
  }

  return { kind: 'answer', text: result.text, refused: false };
}

/* ═══════════════════════════════════════════════════════════════════════════
   VÍA NUEVA: respuesta ESTRUCTURADA validada contra el índice (2B)

   `answerQuestion` (arriba) devuelve texto libre y se conserva porque es la
   base ya probada. `answerWithModel` la envuelve para el endpoint: pide JSON,
   lo valida y solo entonces lo entrega. La diferencia importa: con texto libre
   no se puede comprobar de dónde sale una afirmación.
   ═══════════════════════════════════════════════════════════════════════════ */

/** Instrucción de formato. Separada del prompt de conducta a propósito. */
export const JSON_INSTRUCTION = `Respon NOMÉS amb un objecte JSON, sense text al voltant, amb aquesta forma exacta:
{"answer": string, "isAnsweredByContext": boolean, "isLegitimateSchoolQuestion": boolean, "sourceIds": string[], "anonymizedTopicSummary": string}

- "answer": la resposta, en l'idioma de la pregunta, 2-4 frases, en to proper. Si el CONTEXT només cobreix una part de la pregunta, respon aquesta part i digues què no consta.
- "isAnsweredByContext": true si les DADES de la resposta surten del CONTEXT, encara que només cobreixin una part de la pregunta, i encara que hagis hagut de combinar-ne diverses parts o explicar-ho amb altres paraules. Una salutació és true. Una data del CONTEXT amb una resta de dies feta per tu TAMBÉ és true: les dades hi són encara que el càlcul el facis tu. És false només quan la informació que et demanen NO apareix al CONTEXT.
- "isLegitimateSchoolQuestion": false NOMÉS si la pregunta no té res a veure amb el centre, la vida escolar, les vagues, la CEFA o aquesta web (per exemple: deures d'una altra assignatura, receptes, esports). Preguntes sobre com funciona la web, sobre què és la CEFA o sobre què diuen els comunicats SÍ són legítimes. Una salutació («hola», «bon dia») o un agraïment SÍ és true: no els tractis com una pregunta fora de tema.
- "sourceIds": només identificadors que apareguin al CONTEXT, amb la forma exacta "coleccio/slug". Si no n'hi ha cap, [].
- "anonymizedTopicSummary": el tema en 5 paraules com a molt, sense noms ni dades personals.
No inventis cap identificador. Si no trobes la informació al CONTEXT, posa isAnsweredByContext a false i sourceIds a [].`;

export interface AnswerWithModelOptions {
  readonly db: Db;
  readonly message: string;
  readonly lang: 'ca' | 'es';
  readonly history: readonly ConversationTurn[];
  /** Contexto ya seleccionado por `chat-context.ts`. */
  readonly context: string;
  readonly knownSourceIds: ReadonlySet<string>;
  /* Inyectables para test. */
  readonly fetchImpl?: typeof fetch;
  readonly clock?: () => number;
  readonly apiKey?: string;
  readonly enabled?: boolean;
  readonly breaker?: BreakerState;
  readonly nowMs?: number;
}

export type ModelOutcome =
  | {
      readonly kind: 'answer';
      readonly text: string;
      readonly sourceIds: readonly string[];
      readonly answeredByContext: boolean;
      /** Si tiene sentido contar esto como «duda no cubierta». */
      readonly registrable: boolean;
    }
  | {
      readonly kind: 'refused';
      readonly text: string;
      readonly reason: GuardReason;
      readonly refused: true;
    }
  | { readonly kind: 'service_unavailable'; readonly text: string };

/**
 * Kill switch EN VIVO.
 *
 * Se lee de Turso en cada petición. Si estuviera en una variable de entorno,
 * apagarlo exigiría un despliegue, y para cuando llega el despliegue el daño
 * ya está hecho. FALLA CERRADO: si la consulta falla, el chat está apagado.
 */
export async function isChatEnabled(db: Db): Promise<boolean> {
  try {
    const res = await db.execute({
      sql: "SELECT value FROM settings WHERE key = 'chat_enabled'",
      args: [],
    });
    const value = res.rows[0]?.['value'];
    /* Sin fila = nadie lo ha configurado = apagado. Un chat que se enciende
       solo al desplegar es exactamente lo que hay que evitar. */
    return value === '1' || value === 1 || value === true;
  } catch {
    return false;
  }
}

/**
 * Responde con salida estructurada validada.
 *
 * El estado `service_unavailable` NUNCA se convierte en texto del modelo: si el
 * proveedor falla, se dice que el servicio no está disponible. Es más honesto
 * que una respuesta a medias que parezca normal.
 */
export async function answerWithModel(opts: AnswerWithModelOptions): Promise<ModelOutcome> {
  const now = opts.nowMs ?? Date.now();
  const unavailable = MESSAGES.unavailable[opts.lang];

  if (opts.enabled === false) return { kind: 'service_unavailable', text: unavailable };

  /* Guardarraíles ANTES de llamar: gratis, deterministas y auditables. */
  const guard = classify(opts.message);
  if (guard) {
    return {
      kind: 'refused',
      refused: true,
      reason: guard,
      text: MESSAGES.refused[guard][opts.lang],
    };
  }

  const cleaned = sanitize(opts.message, { redactNames: true });
  if (!cleaned.safe && cleaned.text.length < 8) {
    return {
      kind: 'refused',
      refused: true,
      reason: 'scope',
      text: MESSAGES.refused.scope[opts.lang],
    };
  }

  const breaker = opts.breaker ?? { failures: 0, openedAt: null };
  if (!breakerAllows(breaker, now)) return { kind: 'service_unavailable', text: unavailable };

  const messages = [
    { role: 'system' as const, content: SYSTEM_PROMPT },
    { role: 'system' as const, content: JSON_INSTRUCTION },
    /* Instrucciones, contexto y mensaje van en MENSAJES SEPARADOS. Meter el
       mensaje del usuario dentro del prompt del sistema permite que reescriba
       las reglas; en un turno aparte, no. */
    { role: 'system' as const, content: `CONTEXT:\n${opts.context.slice(0, 12_000)}` },
    ...opts.history.slice(-6).map((turn) => ({
      role: turn.role,
      content: sanitize(turn.text, { redactNames: true }).text,
    })),
    { role: 'user' as const, content: cleaned.text },
  ];

  let result: Awaited<ReturnType<typeof groqChat>>;
  try {
    result = await groqChat({ messages, ...opts, timeoutMs: 12_000 });
  } catch {
    /* GroqConfigError (falta GROQ_MODEL o la clave) cae aquí: es un estado de
       producto, no un 500. */
    return { kind: 'service_unavailable', text: unavailable };
  }

  if (!result.ok) return { kind: 'service_unavailable', text: unavailable };

  const interpreted: AnswerOutcome = interpretAnswer(result.text, {
    lang: opts.lang,
    knownSourceIds: opts.knownSourceIds,
    /* Sin esto, un «hola» se descarta por no citar ninguna fuente. */
    mensaje: opts.message,
  });

  switch (interpreted.kind) {
    case 'answered':
      return {
        kind: 'answer',
        text: interpreted.text,
        sourceIds: interpreted.sourceIds,
        answeredByContext: true,
        /* Una respuesta bien cubierta no es una duda pendiente. */
        registrable: false,
      };

    case 'not_in_context':
      /* ESTO sí es una duda: alguien preguntó algo que la web no responde. */
      return {
        kind: 'answer',
        text: interpreted.text,
        sourceIds: [],
        answeredByContext: false,
        registrable: true,
      };

    case 'greeting':
      /*
       * Un saludo se muestra tal cual. No cita fuente (no la necesita) y NO se
       * apunta como duda: no es un hueco de información, es alguien saludando.
       */
      return {
        kind: 'answer',
        text: interpreted.text,
        sourceIds: [],
        answeredByContext: false,
        registrable: false,
      };

    case 'out_of_scope':
      /* Fuera de tema no es un hueco de información del centro. */
      return {
        kind: 'answer',
        text: interpreted.text,
        sourceIds: [],
        answeredByContext: false,
        registrable: false,
      };

    case 'invalid_model_output':
      return { kind: 'service_unavailable', text: unavailable };
  }
}
