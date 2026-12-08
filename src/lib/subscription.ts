/**
 * SubscriptionService — CONTRACTE de subscripció (double opt-in).
 *  1) subscribe(email, consent) → estat «confirmant»: s'enviaria un correu
 *     de confirmació (cap adreça activa sense confirmar).
 *  2) confirm(token) → estat «subscrit» | «error».
 *
 * Implementació: MOCK (no desa res, no envia correus). El backend real
 * (Turso/KV, correu a la UE, RFC 8058) queda descrit al README com a
 * contracte PENDENT de connectar.
 */
export type SubscriptionState = 'inicial' | 'confirmant' | 'subscrit' | 'error';

export interface SubscriptionResult {
  state: Exclude<SubscriptionState, 'inicial'>;
  /** Missatge visible per a l'usuari/ua. */
  message: string;
}

export interface SubscriptionService {
  readonly nom: string;
  subscribe(email: string, consent: boolean): Promise<SubscriptionResult>;
  confirm(token: string): Promise<SubscriptionResult>;
}

const MSG_CONFIRMANT_CA =
  'Simulació: no s’ha desat res. En un entorn real, ara rebràs un correu per a confirmar l’adreça (double opt-in) i només quedaràs subscrit/da ho confirmes.';
const MSG_CONFIRMANT_ES =
  'Simulación: no se ha guardado nada. En un entorno real, ahora recibirías un correo para confirmar la dirección (double opt-in) y solo quedarías suscrito/a si la confirmas.';
const MSG_SUBSCRIT_CA =
  'Simulació d’confirmació: l’adreça quedaria activada. Res real s’ha desat.';
const MSG_SUBSCRIT_ES =
  'Simulación de confirmación: la dirección quedaría activada. No se ha guardado nada real.';
const MSG_ERROR_CA = 'Token invàlid o caducat (simulació).';
const MSG_ERROR_ES = 'Token inválido o caducado (simulación).';

export class MockSubscriptionService implements SubscriptionService {
  readonly nom = 'Mock (sense desament)';

  async subscribe(email: string, consent: boolean): Promise<SubscriptionResult> {
    void email;
    const ca = document.documentElement.lang !== 'es';
    if (!consent) {
      return { state: 'error', message: ca ? MSG_ERROR_CA : MSG_ERROR_ES };
    }
    // Idioma del document (la pàgina crida i mostra el missatge).
    return {
      state: 'confirmant',
      message: ca ? MSG_CONFIRMANT_CA : MSG_CONFIRMANT_ES,
    };
  }

  async confirm(token: string): Promise<SubscriptionResult> {
    if (!token) return { state: 'error', message: MSG_ERROR_CA };
    const ca = document.documentElement.lang !== 'es';
    return { state: 'subscrit', message: ca ? MSG_SUBSCRIT_CA : MSG_SUBSCRIT_ES };
  }
}
