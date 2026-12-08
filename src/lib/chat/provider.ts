/**
 * ChatProvider — INTERFÍCIE del xat (contracte per darrere de la UI).
 * La web només parla amb aquesta interfície: així es pot canviar el
 * simulador local per un adaptador API real sense tocar la interfície.
 *
 * REGLA DE SEGURETAT: la clau de cap API mai va al client. Aquesta web
 * és estàtica: un adaptador real necessita un endpoint intermediari
 * (serverless) on visqui la clau — veure README (contracte, no connectat).
 */
export interface ChatMessage {
  /** Qui parla: 'ia' (sistema) o 'tu' (usuari/ua). */
  role: 'ia' | 'tu';
  text: string;
}

export interface ChatReply {
  text: string;
  /** true si la resposta és un rebuig per guardrail (no per error). */
  guardrail?: boolean;
}

export interface ChatProvider {
  /** Nom visible a la interfície («mode simulat» vs «connectat»). */
  readonly nom: string;
  /** Envia l'últim missatge i torna la resposta. */
  send(history: ChatMessage[], prompt: string): Promise<ChatReply>;
}
