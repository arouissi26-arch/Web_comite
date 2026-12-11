/**
 * src/lib/server/schemas.ts — contratos de entrada y salida de la API.
 *
 * POR QUÉ TODO AQUÍ Y NO EN CADA ENDPOINT
 * Un contrato suelto en cada archivo acaba divergiendo: el endpoint acepta un
 * campo que el otro no, y el fallo aparece en producción con un 500 en vez de
 * un 400. Aquí hay una sola fuente, y los tests recorren los casos límite.
 *
 * REGLA: LAS RESPUESTAS NO LLEVAN DETALLES INTERNOS.
 * Los esquemas de error devuelven un `code` estable y un mensaje apto para
 * mostrarse; nunca el error del proveedor tal cual.
 */
import { z } from 'zod';

/* ── Comunes ─────────────────────────────────────────────────────────────── */

export const langSchema = z.enum(['ca', 'es']);
export type Lang = z.infer<typeof langSchema>;

/** Correo normalizado: minúsculas y sin espacios. Se valida, no se adivina. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'invalid_email');

/**
 * Token opaco que llega por URL. Se limita el alfabeto y la longitud: un
 * token de 500 KB no tiene por qué llegar a un SHA-256.
 */
export const tokenSchema = z
  .string()
  .min(20)
  .max(200)
  .regex(/^[A-Za-z0-9_-]+$/, 'invalid_token');

export const turnstileTokenSchema = z.string().min(10).max(4096);

/** Error uniforme. `code` es lo que se traduce en el frontend. */
export const apiErrorSchema = z.object({
  ok: z.literal(false),
  code: z.enum([
    'invalid_input',
    'invalid_token',
    'expired',
    'rate_limited',
    'captcha_failed',
    'service_unavailable',
    'unauthorized',
    'forbidden',
    'not_found',
    'conflict',
    'internal',
  ]),
  /** Campos con error (solo para formularios). Nunca valores enviados. */
  fields: z.record(z.string(), z.string()).optional(),
  retryAfterSeconds: z.number().int().positive().optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

/* ── Suscripción ─────────────────────────────────────────────────────────── */

export const subscribeInput = z.object({
  email: emailSchema,
  lang: langSchema.default('ca'),
  /* Art. 7 LOPDGDD: se declara la edad, no se verifica. Se exige true, pero el
     servidor NO lo presenta como prueba de autorización parental. */
  ageConfirmed: z.literal(true),
  turnstileToken: turnstileTokenSchema,
});
export type SubscribeInput = z.infer<typeof subscribeInput>;

export const subscribeOutput = z.object({
  ok: z.literal(true),
  state: z.literal('pending'),
  message: z.string(),
});
export type SubscribeOutput = z.infer<typeof subscribeOutput>;

/* ── Confirmación de alta ────────────────────────────────────────────────── */

export const confirmQuery = z.object({ token: tokenSchema });
export const confirmInput = z.object({ token: tokenSchema });

export const confirmOutput = z.object({
  ok: z.boolean(),
  state: z.enum(['confirmed', 'already_confirmed', 'expired', 'invalid']),
});
export type ConfirmOutput = z.infer<typeof confirmOutput>;

/* ── Baja ────────────────────────────────────────────────────────────────── */

export const unsubscribeInput = z.object({
  token: tokenSchema,
  /** 'one_click' viene de la List-Unsubscribe de RFC 8058 (POST). */
  source: z.enum(['link', 'one_click', 'admin']).default('link'),
});
export type UnsubscribeInput = z.infer<typeof unsubscribeInput>;

export const unsubscribeOutput = z.object({
  ok: z.boolean(),
  state: z.enum(['unsubscribed', 'already_absent', 'invalid']),
});
export type UnsubscribeOutput = z.infer<typeof unsubscribeOutput>;

/* ── Contacto ────────────────────────────────────────────────────────────── */

export const contactInput = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(4000),
  lang: langSchema.default('ca'),
  turnstileToken: turnstileTokenSchema,
});
export type ContactInput = z.infer<typeof contactInput>;

export const contactOutput = z.object({
  ok: z.literal(true),
  message: z.string(),
});

/* ── Chat ────────────────────────────────────────────────────────────────── */

export const chatInput = z.object({
  message: z.string().trim().min(1).max(600),
  lang: langSchema.default('ca'),
  turnstileToken: turnstileTokenSchema,
  /** Solo las últimas vueltas: el servidor no guarda historial completo. */
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1200),
      }),
    )
    .max(6)
    .default([]),
});
export type ChatInput = z.infer<typeof chatInput>;

export const chatOutput = z.object({
  ok: z.literal(true),
  text: z.string(),
  guard: z.enum(['persuasion', 'legal', 'scope']).nullable(),
  /** true cuando la respuesta es una negativa por guardarraíl, no información. */
  refused: z.boolean(),
});
export type ChatOutput = z.infer<typeof chatOutput>;

/* ── Webhooks ────────────────────────────────────────────────────────────── */

/** Brevo manda un array de eventos. Solo se usan los campos que importan. */
export const brevoWebhookInput = z
  .array(
    z.object({
      event: z.string(),
      email: emailSchema.optional(),
      message_id: z.string().optional(),
      'message-id': z.string().optional(),
      date: z.string().optional(),
      reason: z.string().optional(),
    }),
  )
  .min(1)
  .max(500);

export const telegramUpdateInput = z.object({
  update_id: z.number(),
  callback_query: z
    .object({
      id: z.string(),
      from: z.object({ id: z.number() }),
      data: z.string().max(64).optional(),
      message: z.object({ message_id: z.number(), chat: z.object({ id: z.number() }) }).optional(),
    })
    .optional(),
  message: z
    .object({
      message_id: z.number(),
      chat: z.object({ id: z.number() }),
      text: z.string().optional(),
    })
    .optional(),
});
export type TelegramUpdate = z.infer<typeof telegramUpdateInput>;

/* ── Previsualización firmada ────────────────────────────────────────────── */

export const previewQuery = z.object({ token: z.string().min(20).max(400) });

/* ── Analítica sin cookies ───────────────────────────────────────────────── */

export const analyticsInput = z.object({
  event: z.enum(['page_view', 'subscribe_intent', 'chat_open', 'map_load']),
  lang: langSchema,
  path: z
    .string()
    .max(120)
    .regex(/^\/(?:ca|es)\//, 'invalid_path'),
});

/* ── Administración ──────────────────────────────────────────────────────── */

export const adminLoginInput = z.object({
  password: z.string().min(12).max(200),
  turnstileToken: turnstileTokenSchema,
});

export const adminConfigInput = z.object({
  chatEnabled: z.boolean().optional(),
  chatDailyLimitPerBucket: z.number().int().min(1).max(200).optional(),
});

export const adminUrgencyInput = z.object({
  /** Referencia de la vaga en Git (no un id de base de datos). */
  ref: z.string().regex(/^[a-z0-9-]+$/),
  action: z.enum(['mark_urgent', 'clear_urgent', 'cancel', 'uncancel']),
  reason: z.string().trim().min(10).max(280),
});

export const adminResolveQuestionInput = z.object({
  id: z.number().int().positive(),
  resolved: z.boolean(),
});

/* ── Redactor: extracción con evidencia ──────────────────────────────────── */

/**
 * Cada campo factual es null o un objeto con `value` y `quote`.
 *
 * `quote` debe aparecer literalmente en el texto fuente: es la única forma de
 * que una afirmación sea auditable. Si la cita no está, el ensamblador
 * convierte el campo en null, aunque el modelo se haya inventado una.
 */
export const evidencedText = z
  .object({
    value: z.string().min(1).max(600),
    quote: z.string().min(3).max(600),
  })
  .nullable();

export const evidencedDate = z
  .object({
    value: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    quote: z.string().min(3).max(300),
  })
  .nullable();

export const extractionSchema = z.object({
  convenedBy: evidencedText,
  convenedAt: evidencedDate,
  strikeDates: z.array(evidencedDate).max(30),
  strikeType: evidencedText,
  scope: evidencedText,
  causes: z.array(evidencedText).max(20),
  objectives: z.array(evidencedText).max(20),
  demands: z.array(evidencedText).max(20),
  mobilizations: z
    .array(
      z.object({
        name: evidencedText,
        date: evidencedDate,
        time: z
          .string()
          .regex(/^\d{2}:\d{2}$/)
          .nullable(),
        address: evidencedText,
      }),
    )
    .max(20),
  source: z.object({
    url: z.url(),
    title: z.string().max(300),
  }),
  lang: langSchema,
});
export type Extraction = z.infer<typeof extractionSchema>;

/** Lo que el modelo NO puede devolver: se rechaza explícitamente. */
export const FORBIDDEN_OUTPUT_KEYS = [
  'number',
  'year',
  'requirements',
  'requisits',
  'requisitos',
  'procedures',
  'changes',
  'members',
  'approved',
] as const;

export const redactorOutput = z.object({
  ca: extractionSchema,
  es: extractionSchema,
});
export type RedactorOutput = z.infer<typeof redactorOutput>;
