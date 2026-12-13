/**
 * POST /api/chat — el asistente del sitio.
 *
 * LOS DIEZ PASOS, EN ORDEN
 *  1. Tamaño del cuerpo (antes de leerlo).
 *  2. JSON + zod.
 *  3. Turnstile (falla cerrado en producción).
 *  4. Rate limit diario por IP seudonimizada (HMAC, nunca la IP).
 *  5. Límite global del día (freno de gasto).
 *  6. Kill switch EN VIVO: se lee de la base en cada petición, no del build.
 *  7. Guardarraíles deterministas.
 *  8. Minimización de PII.
 *  9. Groq (único proveedor) con timeout y breaker.
 * 10. Validación estricta de la salida contra el índice.
 *
 * PROHIBICIÓN ABSOLUTA: este archivo y todo lo que importa no pueden alcanzar
 * DeepSeek. `architecture.test.ts` lo comprueba siguiendo el grafo de imports.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../lib/server/db';
import { TurnstileConfigError, verifyTurnstile } from '../../lib/server/turnstile';
import { consume } from '../../lib/server/rate-limit';
import { sanitize } from '../../lib/server/pii-sanitizer';
import { answerWithModel, isChatEnabled } from '../../lib/server/ai/chat';
import { ANSWER_TEXTS } from '../../lib/server/ai/chat-answer';
import { recordDoubt } from '../../lib/server/doubt-detector';
import { preguntaConContexto, selectContext } from '../../lib/server/chat-context';
import chatIndex from '../../data/chat-index.json';

export const prerender = false;

const MAX_BODY_BYTES = 4 * 1024;
/** Freno de gasto: por encima de esto el asistente descansa hasta mañana. */
const DAILY_GLOBAL_LIMIT = 800;
const PER_USER_DAILY_LIMIT = 30;

const chatInput = z.object({
  message: z.string().trim().min(2).max(500),
  lang: z.enum(['ca', 'es']).default('ca'),
  turnstileToken: z.string().max(2048).optional(),
  /** Turnos anteriores. Corto a propósito: menos contexto, menos riesgo. */
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(500) }))
    .max(6)
    .default([]),
  /** Honeypot: si viene relleno, es un bot. */
  website: z.string().max(200).optional(),
});

const json = (body: unknown, status = 200, extra: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extra,
    },
  });

/** Respuesta de producto cuando algo falla. El cliente pinta `text`. */
/*
 * 503, NO 200.
 *
 * `json(body)` usa 200 por defecto, así que este camino —el chat apagado, el
 * presupuesto diario agotado o el captcha sin configurar— respondía «service
 * unavailable» con código 200. Un 200 le dice al navegador, al CDN y a
 * cualquier monitorización que todo fue bien, y el mensaje de error se pierde
 * entre las respuestas correctas. `retry-after` a una hora evita que el
 * cliente reintente en bucle un servicio que sabemos caído.
 */
const unavailable = (lang: 'ca' | 'es'): Response =>
  json(
    {
      ok: false,
      code: 'service_unavailable',
      text: {
        ca: 'Servei no disponible en aquest moment.',
        es: 'Servicio no disponible en este momento.',
      }[lang],
    },
    503,
    { 'retry-after': '3600' },
  );

const KNOWN_SOURCES = new Set<string>(chatIndex.sourceIds);

export const POST: APIRoute = async ({ request }) => {
  /* 1 · Tamaño antes de leer. */
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) return json({ ok: false, code: 'invalid_input' }, 413);

  /* 2 · JSON + zod. */
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, code: 'invalid_input' }, 400);
  }

  if (
    typeof raw === 'object' &&
    raw !== null &&
    String((raw as Record<string, unknown>)['website'] ?? '').length > 0
  ) {
    /* Bot: se contesta igual que a una pregunta sin respuesta, sin gastar IA. */
    return json({ ok: true, text: ANSWER_TEXTS.notInContext.ca, sources: [] });
  }

  const parsed = chatInput.safeParse(raw);
  if (!parsed.success) {
    return json(
      {
        ok: false,
        code: 'invalid_input',
        fields: parsed.error.issues.map((i) => i.path.join('.')),
      },
      400,
    );
  }
  const input = parsed.data;

  /* 3 · Turnstile. */
  const ip = request.headers.get('x-real-ip') ?? 'unknown';
  /*
   * SIN CLAVE DE TURNSTILE, 503 Y NO 500.
   *
   * `verifyTurnstile` lanza `TurnstileConfigError` cuando falta
   * `TURNSTILE_SECRET_KEY`. Es el mismo defecto que tenían `/api/contact` y
   * `/api/subscribe`: el visitante veía un 500 con la traza del servidor. Aquí
   * importa el doble, porque este endpoint es el único que gasta dinero real
   * (llamadas a Groq) y un error sin capturar deja el chat muerto sin que el
   * log diga por qué.
   */
  let captcha: Awaited<ReturnType<typeof verifyTurnstile>>;
  try {
    captcha = await verifyTurnstile(input.turnstileToken, { remoteIp: ip });
  } catch (err) {
    if (err instanceof TurnstileConfigError) return unavailable(input.lang);
    throw err;
  }
  if (!captcha.ok) return json({ ok: false, code: 'captcha_failed' }, 400);

  const db = getDb();

  /* 4 · Rate limit por IP seudonimizada. `consume` aplica el HMAC. */
  const perUser = await consume(db, ip, {
    scope: 'chat',
    limit: PER_USER_DAILY_LIMIT,
    windowSeconds: 24 * 3600,
  });
  if (!perUser.allowed) {
    return json(
      {
        ok: false,
        code: 'rate_limited',
        text: {
          ca: 'Has fet moltes preguntes avui. Torna-ho a provar demà.',
          es: 'Has hecho muchas preguntas hoy. Vuelve a intentarlo mañana.',
        }[input.lang],
      },
      429,
    );
  }

  /* 5 · Límite global: protege el presupuesto, no a la persona. */
  const global = await consume(db, 'global', {
    scope: 'chat-global',
    limit: DAILY_GLOBAL_LIMIT,
    windowSeconds: 24 * 3600,
  });
  if (!global.allowed) return unavailable(input.lang);

  /* 6 · Kill switch EN VIVO: si alguien lo apaga, el siguiente mensaje lo nota. */
  if (!(await isChatEnabled(db))) return unavailable(input.lang);

  /* 7 y 8 · Guardarraíles y minimización los aplica `answerWithModel`, que
     además valida la salida del modelo contra el índice. */
  /*
     La búsqueda usa la pregunta ANTERIOR cuando la actual es un «¿y cuándo?».
     Al modelo se le sigue mandando la pregunta tal cual: el historial ya va
     aparte y no conviene repetírsela.
  */
  const context = selectContext(
    preguntaConContexto(input.message, input.history),
    chatIndex.entries,
    input.lang,
  );

  const outcome = await answerWithModel({
    db,
    message: input.message,
    lang: input.lang,
    history: input.history,
    context,
    knownSourceIds: KNOWN_SOURCES,
  });

  if (outcome.kind === 'service_unavailable') {
    /*
     * 503 CON EL TEXTO DEL MODELO, NO 200.
     *
     * Aquí está el tercer camino que devolvía `ok: false` con 200: cuando Groq
     * falla o el cortacircuitos está abierto. El texto que explica qué pasa
     * (`outcome.text`) se conserva; lo que cambia es el código, para que el
     * cliente y las métricas distingan «no hay respuesta» de «aquí está».
     */
    return json({ ok: false, code: 'service_unavailable', text: outcome.text }, 503, {
      'retry-after': '300',
    });
  }

  if (outcome.kind === 'refused') {
    /* No se registra como duda: una negativa por ámbito no es un hueco de
       información del centro. Registraría «opinion» y «legal» como temas. */
    return json({
      ok: true,
      text: outcome.text,
      sources: [],
      refused: true,
      reason: outcome.reason,
    });
  }

  /* Solo los temas sanos llegan aquí. `recordDoubt` no puede lanzar el chat:
     si el contador falla, la respuesta ya está calculada y se entrega igual. */
  if (outcome.registrable) {
    try {
      const minimized = sanitize(input.message, { redactNames: true });
      await recordDoubt({ db, message: minimized.text, lang: input.lang });
    } catch {
      /* Silencio deliberado: la telemetría no puede tumbar el producto. */
    }
  }

  return json({
    ok: true,
    text: outcome.text,
    sources: outcome.sourceIds,
    answeredByContext: outcome.answeredByContext,
  });
};
