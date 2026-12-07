/**
 * chat.ts — lógica del xat informatiu (pura, testeada).
 *
 * Interfaz `ChatProvider`: la isla no sabe si responde un simulador
 * local o una API real. Hoy hay dos implementaciones:
 *  - `createLocalProvider()`: respuestas por reglas sobre los datos
 *    publicados. Sin red. Es la que está activa.
 *  - `createRemoteProvider(config)`: adaptador preparado para una API
 *    real (endpoint propio). NO se conecta, y la clave NUNCA va al
 *    cliente: el endpoint tiene que ser un proxy del servidor.
 *
 * Guardarraíles (visibles, no silenciosos): el asistente no opina de
 * política ni da consejo legal. Si la pregunta va por ahí, lo dice y
 * reconduce a lo publicado.
 */

export interface ChatFacts {
  /** ¿Hay alguna convocatoria publicada? */
  hasStrike: boolean;
  /** Fecha de la próxima, ya formateada. */
  nextDate?: string;
  /** Lugar principal, ya formateado. */
  nextPlace?: string;
  /** ¿El procedimiento del centro está publicado? */
  procedurePublished: boolean;
  /** Número de comunicado del procedimiento, si existe. */
  procedureRelease?: number;
  /** Correo genérico, si está configurado. */
  contactEmail?: string;
}

export interface ChatMessages {
  greeting: string;
  noStrike: string;
  /**
   * Plantilla con `{date}` y `{place}`. NO es una función: los mensajes
   * viajan a la isla como JSON y las funciones desaparecen al serializar
   * (con una función aquí, el xat contestaba siempre «no tengo esa
   * información»). Así el texto es el mismo en servidor, en la isla y en
   * los tests.
   */
  nextStrike: string;
  procedure: string;
  procedurePublished: string;
  map: string;
  contact: string;
  subscription: string;
  refusalPolitical: string;
  refusalLegal: string;
  refusalOther: string;
  fallback: string;
}

export interface ChatReply {
  text: string;
  /** Etiqueta del guardarraíl aplicado, para mostrarla en la interfaz. */
  kind: "info" | "refusal";
  /** Id del guardarraíl, para trazas y tests. */
  guardrail?: "political" | "legal" | "scope";
}

/** Clasificación de intenciones por palabras clave (ca + es). */
const INTENTS: { id: string; words: string[] }[] = [
  {
    id: "political",
    words: [
      "vota", "votar", "vot ", "opina", "opinio", "polític", "politic",
      "partit", "partido", "independent", "espanyol", "español", "dreta",
      "esquerra", "izquierda", "derecha", "boicot", "creus que", "és bo",
      "es bueno", "millor no anar", "convé",
    ],
  },
  {
    id: "legal",
    words: [
      "legal", "jurídic", "juridic", "advocat", "abogado", "denuncia",
      "sanció", "sancion", "expedient", "conseqüèn", "consecuen", "obligat",
      "tinc dret", "tengo derecho", "il·legal", "ilegal", "normativa",
    ],
  },
  {
    id: "procedure",
    words: [
      "procediment", "procedimiento", "com puc exercir", "com exercir",
      "requisit", "autoritzaci", "autorizaci", "paper", "justificar",
      "comunicar a casa", "habilitaci",
    ],
  },
  {
    id: "when",
    words: [
      "quan", "cuándo", "cuando", "data", "fecha", "propera", "próxima",
      "proxima", "compte enrere", "cuenta atrás", "dies falten",
    ],
  },
  {
    id: "where",
    words: [
      "on és", "on es", "dónde", "donde", "concentra", "mapa", "lloc",
      "lugar", "punt de trobada", "punto de encuentro",
    ],
  },
  {
    id: "contact",
    words: ["contacte", "contacto", "escriure", "escribir", "correu", "correo", "email"],
  },
  {
    id: "subscribe",
    words: ["subscri", "suscri", "avís", "avisos", "avisos per correu", "notificaci"],
  },
];

/** Normaliza para comparar: minúsculas y sin acentos (aproximado). */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Detecta el guardarraíl que aplica, si hay uno. */
export function detectGuardrail(text: string): "political" | "legal" | null {
  const n = normalize(text);
  for (const intent of INTENTS) {
    if (intent.id !== "political" && intent.id !== "legal") continue;
    if (intent.words.some((w) => n.includes(normalize(w)))) {
      return intent.id as "political" | "legal";
    }
  }
  return null;
}

/** Detecta la intención informativa. */
export function detectIntent(text: string): string | null {
  const n = normalize(text);
  for (const intent of INTENTS) {
    if (intent.words.some((w) => n.includes(normalize(w)))) return intent.id;
  }
  return null;
}

/** Sustituye `{clave}` por su valor. Deja el marcador si falta el dato. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
}

/**
 * Respuesta del simulador local. Función pura: mismas entradas, misma
 * salida (los tests la cubren).
 */
export function answerLocal(text: string, facts: ChatFacts, m: ChatMessages): ChatReply {
  const guardrail = detectGuardrail(text);
  if (guardrail === "political") {
    return { text: m.refusalPolitical, kind: "refusal", guardrail: "political" };
  }
  if (guardrail === "legal") {
    return { text: m.refusalLegal, kind: "refusal", guardrail: "legal" };
  }

  const intent = detectIntent(text);
  switch (intent) {
    case "when":
      if (!facts.hasStrike) return { text: m.noStrike, kind: "info" };
      if (facts.nextDate)
        return {
          text: fill(m.nextStrike, {
            date: facts.nextDate,
            place: facts.nextPlace ?? "—",
          }),
          kind: "info",
        };
      return { text: m.fallback, kind: "info" };
    case "where":
      return facts.hasStrike
        ? { text: m.map, kind: "info" }
        : { text: m.noStrike, kind: "info" };
    case "procedure":
      return {
        text: facts.procedurePublished ? m.procedurePublished : m.procedure,
        kind: "info",
      };
    case "contact":
      return { text: m.contact, kind: "info" };
    case "subscribe":
      return { text: m.subscription, kind: "info" };
    case "political":
      return { text: m.refusalPolitical, kind: "refusal", guardrail: "political" };
    case "legal":
      return { text: m.refusalLegal, kind: "refusal", guardrail: "legal" };
    default:
      // Sin intención reconocible: se declara el alcance en vez de
      // inventar una respuesta. Es la diferencia entre informar y alucinar.
      return { text: m.fallback, kind: "info", guardrail: "scope" };
  }
}

/* ── Contratos de proveedor ─────────────────────────────────────────── */

export interface ChatProvider {
  readonly id: "local" | "remote";
  send(message: string): Promise<ChatReply>;
}

export function createLocalProvider(facts: ChatFacts, messages: ChatMessages): ChatProvider {
  return {
    id: "local",
    async send(message: string) {
      // Latencia simulada mínima para que la interfaz muestre el estado
      // "escribiendo" y no parezca que responde instantáneamente una IA.
      await new Promise((r) => setTimeout(r, 250));
      return answerLocal(message, facts, messages);
    },
  };
}

/**
 * Adaptador a API real. NO SE USA TODAVÍA y no tiene endpoint por defecto:
 * se instancia solo cuando exista un backend proxy.
 *
 * La clave de API vive en el servidor. Este objeto solo conoce la URL
 * del proxy; si alguien pone una clave aquí, está en el cliente y es un
 * fallo de seguridad (por eso el tipo no tiene campo `apiKey`).
 */
export interface RemoteConfig {
  endpoint: string;
  /** Cabeceras no secretas (p. ej. idioma). */
  headers?: Record<string, string>;
}

export function createRemoteProvider(config: RemoteConfig): ChatProvider {
  return {
    id: "remote",
    async send(message: string) {
      const res = await fetch(config.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", ...(config.headers ?? {}) },
        body: JSON.stringify({ message }),
      });
      if (!res.ok) throw new Error(`Chat proxy ${res.status}`);
      const data = (await res.json()) as { text?: unknown; kind?: unknown };
      if (typeof data.text !== "string") throw new Error("Respuesta sin texto");
      return {
        text: data.text,
        kind: data.kind === "refusal" ? "refusal" : "info",
      };
    },
  };
}
