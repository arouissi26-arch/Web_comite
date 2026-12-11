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
      ca: 'La CCV no dona opinions ni fa campanya: només informa del que publiquen les organitzacions convocants.',
      es: 'La CCV no da opiniones ni hace campaña: solo informa de lo que publiquen las organizaciones convocantes.',
    },
    legal: {
      ca: 'Això és una consulta jurídica. La CCV no pot assessorar-te: consulta el procediment del centre o una persona adulta de confiança.',
      es: 'Esto es una consulta jurídica. La CCV no puede asesorarte: consulta el procedimiento del centro o una persona adulta de confianza.',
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

export const SYSTEM_PROMPT = `Ets l'assistent informatiu de la CCV (Comissió de Comunicació de Vagues), una comissió d'estudiants de secundària.

Regles estrictes:
- Només respons amb informació que aparegui al CONTEXT. Si no hi és, digues que no ho saps i indica on consultar-ho.
- No dones opinions polítiques, no aconselles participar ni no participar, no fas campanya.
- No dones assessorament jurídic ni interpretes normes.
- No inventes requisits, terminis ni procediments del centre.
- No demanes mai dades personals (nom, correu, telèfon, curs, grup).
- Respon en l'idioma de la pregunta, en 1–3 frases, sense enumerar si no cal.
- Si la pregunta conté dades personals, ignora-les: no les repeteixis.`;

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
