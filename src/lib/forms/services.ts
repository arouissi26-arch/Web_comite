/**
 * lib/forms/services.ts — contratos de los dos formularios, sin backend.
 *
 * POR QUÉ UNA INTERFAZ
 * El formulario de contacto y la suscripción tendrán servicios reales (un
 * endpoint, Turso/KV, un proveedor de correo en la UE). Hoy son mocks. Si el
 * componente llamara a `fetch` directamente, conectar el backend obligaría a
 * reescribir el formulario, los estados de error y los tests.
 *
 * El contrato del backend real está documentado en README.md, no aquí: este
 * archivo es el contrato del CLIENTE.
 */

export interface ContactPayload {
  readonly name: string;
  readonly email: string;
  readonly subject: string;
  readonly message: string;
}

export interface SubmitResult {
  readonly ok: boolean;
  /** Campos con error, para asociar el mensaje al input. */
  readonly errors?: Readonly<Record<string, string>>;
  /** Mensaje del servidor para mostrar en el estado de envío. */
  readonly message?: string;
}

export interface ContactService {
  readonly id: string;
  readonly simulated: boolean;
  send(payload: ContactPayload): Promise<SubmitResult>;
}

/** Validación de correo deliberadamente simple: no se valida RFC 5322 a mano. */
export const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

/**
 * Mock de contacto: NO envía nada y NO guarda nada.
 * Hace una pausa para que el estado «enviando» sea observable y devuelve los
 * mismos errores que devolvería el backend, para poder probar la UI entera.
 */
export function createMockContactService(delays = { ms: 700 }): ContactService {
  return {
    id: 'mock-contact',
    simulated: true,
    async send(payload: ContactPayload): Promise<SubmitResult> {
      await new Promise((r) => setTimeout(r, delays.ms));
      const errors: Record<string, string> = {};
      if (payload.name.trim().length < 2) errors.name = 'required';
      if (!isEmail(payload.email)) errors.email = 'email';
      if (payload.message.trim().length < 10) errors.message = 'required';
      if (Object.keys(errors).length > 0) return { ok: false, errors };
      /* Nada sale del navegador. Ni siquiera se registra en consola. */
      return { ok: true };
    },
  };
}

/* ── Suscripción: double opt-in ─────────────────────────────────────────── */

export type SubscriptionState =
  | 'pending'
  | 'confirmed'
  | 'error'
  | 'unsubscribed'
  | 'captcha'
  | 'rate'
  | 'unavailable'
  | 'network';

export interface SubscriptionService {
  readonly id: string;
  readonly simulated: boolean;
  /** Alta: debe enviar un correo de confirmación. Nunca confirma sola. */
  request(email: string): Promise<SubscriptionState>;
  /** Confirmación desde el enlace del correo. */
  confirm(token: string): Promise<SubscriptionState>;
  /** Baja. */
  unsubscribe(token: string): Promise<SubscriptionState>;
}

/**
 * Mock de suscripción. Devuelve SIEMPRE `pending` en el alta: un double
 * opt-in que confirmara en el primer paso no sería double opt-in, y ese es el
 * error que este mock existe para hacer imposible.
 */
export function createMockSubscriptionService(delays = { ms: 600 }): SubscriptionService {
  return {
    id: 'mock-subscription',
    simulated: true,
    async request(email: string): Promise<SubscriptionState> {
      await new Promise((r) => setTimeout(r, delays.ms));
      return isEmail(email) ? 'pending' : 'error';
    },
    async confirm(token: string): Promise<SubscriptionState> {
      await new Promise((r) => setTimeout(r, delays.ms));
      /* En el mock, cualquier token no vacío confirma; uno vacío es error. */
      return token.trim().length > 0 ? 'confirmed' : 'error';
    },
    async unsubscribe(token: string): Promise<SubscriptionState> {
      await new Promise((r) => setTimeout(r, delays.ms));
      return token.trim().length > 0 ? 'unsubscribed' : 'error';
    },
  };
}
