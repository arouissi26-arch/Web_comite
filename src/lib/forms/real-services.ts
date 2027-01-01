/**
 * lib/forms/real-services.ts — los servicios que SÍ hablan con el backend.
 *
 * POR QUÉ EXISTE ESTE ARCHIVO
 * `services.ts` define los contratos y los mocks. Los mocks siguen ahí para las
 * pruebas de UI y para la demostración estática, pero el sitio publicado
 * estaba usando los mocks: la web no enviaba nada.
 *
 * Aquí están los tres servicios reales con EL MISMO CONTRATO, así que los
 * componentes no cambian de forma: solo cambia qué se instancia.
 *
 * CADA SERVICIO TIENE UN `simulated: false` HONESTO
 * La UI muestra «mode simulat» cuando `simulated === true`. Si un servicio real
 * mintiera diciendo que es simulado, la etiqueta taparía un fallo real; si un
 * mock dijera que es real, el usuario creería que ha enviado algo que no ha
 * salido del navegador.
 */
import type { ChatProvider, ChatReply, GuardReason } from '../chat/providers';
import { errorKey, postJson } from './http';
import type {
  ContactPayload,
  ContactService,
  SubmitResult,
  SubscriptionService,
  SubscriptionState,
} from './services';

/** Idioma del documento, para que el backend responda en el idioma correcto. */
function docLang(): 'ca' | 'es' {
  if (typeof document === 'undefined') return 'ca';
  return document.documentElement.lang.toLowerCase().startsWith('es') ? 'es' : 'ca';
}

/* ── Suscripción ─────────────────────────────────────────────────────────── */

/**
 * Alta real: `POST /api/subscribe`.
 *
 * El backend NUNCA confirma en el primer paso (double opt-in): devuelve
 * `state: 'pending'` y manda un correo. Por eso este servicio no puede
 * devolver `confirmed` en `request()`: sería mentir sobre lo que ha pasado.
 */
export function createSubscriptionService(): SubscriptionService {
  return {
    id: 'api-subscribe',
    simulated: false,

    async request(email: string): Promise<SubscriptionState> {
      /* Sin respuesta de Turnstile no hay nada que enviar: el servidor la exige
         (≥ 10 caracteres) y devolvía «dades no vàlides», que no dice nada. */
      if (readTurnstileToken().length < 10) return 'captcha';
      const out = await postJson<{ state: string }>('/api/subscribe', {
        email,
        lang: docLang(),
        /* Art. 7 LOPDGDD: es una DECLARACIÓN, no una verificación. El servidor
           exige `true`; no se presenta como prueba de autorización parental. */
        ageConfirmed: true,
        turnstileToken: readTurnstileToken(),
      });
      /* El pase ya está gastado: se pide otro para un posible reintento. */
      void renovarTurnstile();

      if (!out.ok) {
        const key = errorKey(out.code);
        return key === 'captcha' || key === 'rate' || key === 'unavailable' || key === 'network'
          ? key
          : 'error';
      }

      /* Solo `pending` es una respuesta buena en el alta. Si el servidor
         dijera `confirmed`, algo se habría saltado el double opt-in: se trata
         como error en vez de darlo por bueno. */
      return out.data.state === 'pending' ? 'pending' : 'error';
    },

    async confirm(token: string): Promise<SubscriptionState> {
      /* La confirmación llega por un ENLACE del correo a `/api/confirm`, no por
         esta isla. No hay nada que hacer aquí sin el `sig` firmado. */
      return token.trim().length > 0 ? 'pending' : 'error';
    },

    async unsubscribe(token: string): Promise<SubscriptionState> {
      /* Igual: la baja llega por el enlace del correo (`/api/unsubscribe`),
         que es one-click y no pasa por JavaScript. */
      return token.trim().length > 0 ? 'pending' : 'error';
    },
  };
}

/* ── Contacto ────────────────────────────────────────────────────────────── */

/**
 * Contacto real: `POST /api/contact`.
 *
 * El backend traduce sus códigos a claves de campo; aquí se devuelven tal cual
 * para que el formulario marque el input que falla.
 */
export function createApiContactService(): ContactService {
  return {
    id: 'api-contact',
    simulated: false,

    async send(payload: ContactPayload): Promise<SubmitResult> {
      if (readTurnstileToken().length < 10) return { ok: false, message: 'captcha_failed' };
      const out = await postJson<{ message: string }>('/api/contact', {
        name: payload.name,
        email: payload.email,
        subject: payload.subject,
        message: payload.message,
        lang: docLang(),
        turnstileToken: readTurnstileToken(),
      });
      /* El pase ya está gastado: se pide otro para un posible reintento. */
      void renovarTurnstile();

      if (out.ok) return { ok: true, message: out.data.message };
      return { ok: false, errors: out.fields, message: out.code };
    },
  };
}

/* ── Chat ────────────────────────────────────────────────────────────────── */

/** Lo que devuelve `/api/chat`. */
interface ChatApiResponse {
  readonly ok: true;
  readonly text: string;
  readonly sources?: readonly string[];
  readonly refused?: boolean;
  readonly reason?: string;
}

/**
 * Chat real: `POST /api/chat`.
 *
 * QUIÉN DECIDE LOS GUARDARRAÍLES
 * El servidor. Este cliente NO clasifica nada: si lo hiciera, bastaría con
 * desactivar JavaScript o manipular la petición para saltárselo. Aquí solo se
 * manda el texto, se recibe la respuesta y se marca si fue una negativa.
 *
 * EL HISTORIAL SE RECORTA A 6
 * El contrato del servidor acepta como máximo 6 turnos (`.max(6)`). Mandar más
 * haría que zod rechazara la petición entera con un 400: el chat dejaría de
 * responder a partir del séptimo mensaje. Se envía la cola, que es lo que el
 * modelo necesita para el contexto inmediato.
 */
export function createApiChatProvider(opts: { hints: ChatHints }): ChatProvider {
  const history: Array<{ role: 'user' | 'assistant'; text: string }> = [];

  return {
    id: 'api-chat',
    simulated: false,

    async send(input: string): Promise<ChatReply> {
      /*
       * PASE NUEVO EN CADA MENSAJE.
       *
       * El pase de Turnstile es de un solo uso: el que gastó el mensaje
       * anterior ya no vale. Antes no se renovaba y el segundo mensaje se
       * rechazaba siempre. Se renueva ANTES de la petición y no se espera
       * bloqueando la interfaz a ciegas: `renovarTurnstile` mira el campo.
       *
       * Si no hay widget (clave sin poner), devuelve `false` al instante y se
       * sigue: el servidor responderá lo que corresponda con su mensaje.
       */
      await renovarTurnstile();
      /* El segundo parámetro (`history`) existía en el contrato pero no se usa:
         el historial real se construye AQUÍ abajo, con lo que de verdad se ha
         enviado y recibido. Se deja fuera de la firma en vez de ignorarlo. */
      const message = input.trim();
      if (message.length === 0) return { text: opts.hints.emptyInput, guard: 'scope' };

      /* El historial se construye AQUÍ, con lo que de verdad se ha enviado y
         recibido. Se pasa al servidor como contexto, sin datos de más. */
      const out = await postJson<ChatApiResponse>('/api/chat', {
        message,
        lang: docLang(),
        turnstileToken: readTurnstileToken(),
        history: history.slice(-6),
      });

      if (!out.ok) {
        return { text: textForError(out.code, opts.hints), guard: 'scope' };
      }

      const answer = typeof out.data.text === 'string' ? out.data.text : '';
      if (answer.length === 0) return { text: opts.hints.unavailable, guard: 'scope' };

      history.push({ role: 'user', text: message }, { role: 'assistant', text: answer });

      /* El servidor manda `refused:true` y el motivo cuando fue un guardarraíl. */
      const guard: GuardReason = out.data.refused
        ? out.data.reason === 'legal'
          ? 'legal'
          : out.data.reason === 'persuasion'
            ? 'persuasion'
            : 'scope'
        : null;

      return { text: answer, guard };
    },
  };
}

/** Textos que el proveedor necesita cuando el backend no contesta. */
export interface ChatHints {
  readonly emptyInput: string;
  readonly unavailable: string;
  readonly rateLimited: string;
  readonly captcha: string;
}

function textForError(code: string, hints: ChatHints): string {
  switch (code) {
    case 'rate_limited':
      return hints.rateLimited;
    case 'captcha_failed':
      return hints.captcha;
    default:
      return hints.unavailable;
  }
}

/* ── Turnstile ───────────────────────────────────────────────────────────── */

/**
 * Lee el token que ha dejado el widget de Turnstile.
 *
 * EL WIDGET TODAVÍA NO ESTÁ EN LAS PÁGINAS (es el paso siguiente). Mientras no
 * esté, esto devuelve cadena vacía y el servidor rechaza con `captcha_failed`;
 * en desarrollo local, `TURNSTILE_DEV_BYPASS=1` deja pasar.
 *
 * Se busca en un input oculto porque así funciona tanto el widget normal como
 * el invisible de Cloudflare: ambos rellenan un campo con `name="cf-turnstile-response"`.
 */
export function readTurnstileToken(): string {
  if (typeof document === 'undefined') return '';
  const el = document.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]');
  return el?.value?.trim() ?? '';
}

/** Lo que hace falta de `window.turnstile`; se declara para no usar `any`. */
interface TurnstileApi {
  reset: (container?: string | HTMLElement) => void;
}

function apiTurnstile(): TurnstileApi | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { turnstile?: TurnstileApi };
  return w.turnstile ?? null;
}

/**
 * Pide un pase NUEVO a Turnstile y espera a que llegue.
 *
 * ── EL FALLO QUE ESTO CORRIGE ─────────────────────────────────────────────
 * Un pase de Turnstile sirve UNA sola vez. El chat lo leía al enviar y no
 * pedía otro: el primer mensaje pasaba y el segundo se rechazaba con
 * `captcha_failed`. Desde fuera parecía «solo puedes mandar un mensaje y
 * tienes que recargar la página», que es exactamente lo que se reportó.
 *
 * `reset()` hace que el widget vuelva a resolver el reto y escriba un pase
 * nuevo en el campo oculto. Se espera a que EL CAMPO CAMBIE, no a un tiempo
 * fijo: esperar «un segundo y medio» funcionaría en un portátil rápido y
 * fallaría en un móvil lento.
 *
 * Si no hay widget (falta la clave, o el script no cargó), devuelve `false`
 * sin bloqueos: el servidor dirá lo que falte con su propio mensaje.
 */
export async function renovarTurnstile(esperaMs = 8000): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const api = apiTurnstile();
  if (!api) return false;

  const campo = (): HTMLInputElement | null =>
    document.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]');
  const antes = campo()?.value ?? '';

  try {
    api.reset();
  } catch {
    return false;
  }

  const inicio = Date.now();
  while (Date.now() - inicio < esperaMs) {
    const ahora = campo()?.value ?? '';
    /* Un pase nuevo es distinto del anterior y no está vacío. */
    if (ahora && ahora !== antes) return true;
    await new Promise((listo) => setTimeout(listo, 100));
  }
  return false;
}
