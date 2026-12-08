/**
 * Contrato del servicio de subscripción + implementación simulada.
 *
 * CONTRATO REAL (documentado, no conectado):
 *
 *   subscribe(email, lang) →
 *     1. POST /api/subscribe  { email, lang, origin }
 *     2. El backend guarda { email_hash, lang, token, expires } en Turso/KV.
 *     3. Envía un correo UE (Proton/Brevo EU/Resend EU) con List-Unsubscribe
 *        y List-Unsubscribe-Post: List-Unsubscribe=One-Click (RFC 8058).
 *     4. El clic confirma: estado `confirmed`. Hasta entonces, `pending`.
 *   unsubscribe(token) → estado `unsubscribed`. Sin motivo, sin fricción.
 *
 * Por qué token y no solo el correo: la baja de una persona no debe poder
 * dispararla otra. El token caduca a los 30 días para la confirmación.
 */

export type SubscriptionState = "idle" | "pending" | "confirmed" | "error" | "unsubscribed";

export interface SubscriptionResult {
  state: SubscriptionState;
  /** Nunca se muestra el correo completo en pantalla (solo en el correo). */
  message?: string;
}

export interface SubscriptionService {
  subscribe(email: string, lang?: "ca" | "es"): Promise<SubscriptionResult>;
  confirm(token: string): Promise<SubscriptionResult>;
  unsubscribe(token: string): Promise<SubscriptionResult>;
}

/** Simulación local: no envía correo, no guarda nada y tarda lo que tardaría. */
export const mockSubscription: SubscriptionService = {
  async subscribe(email: string): Promise<SubscriptionResult> {
    await new Promise((r) => setTimeout(r, 450));
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return { state: "error", message: "invalid-email" };
    }
    return { state: "pending" };
  },
  async confirm(): Promise<SubscriptionResult> {
    await new Promise((r) => setTimeout(r, 300));
    return { state: "confirmed" };
  },
  async unsubscribe(): Promise<SubscriptionResult> {
    await new Promise((r) => setTimeout(r, 300));
    return { state: "unsubscribed" };
  },
};
