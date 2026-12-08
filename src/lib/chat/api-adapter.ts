/**
 * Adaptador API — implementa ChatProvider però NO ESTÀ CONNECTAT.
 * Contracte per a quan hi hagi backend (veure README):
 *   POST {endpoint}  →  { prompt, history }  →  { text }
 * La clau (si n'hi ha) viu al servidor intermediari: MAI al client.
 * Mentrestant, llança un error controlat (la UI mostra el simulador).
 */
import type { ChatMessage, ChatProvider, ChatReply } from './provider';

export interface ApiAdapterConfig {
  /** Endpoint intermediari (serverless). Buit = no connectat. */
  endpoint?: string;
}

export class ApiAdapter implements ChatProvider {
  readonly nom = 'API (no connectada)';
  private readonly endpoint: string | undefined;

  constructor(config: ApiAdapterConfig = {}) {
    this.endpoint = config.endpoint;
  }

  get connectat(): boolean {
    return typeof this.endpoint === 'string' && this.endpoint.length > 0;
  }

  async send(history: ChatMessage[], prompt: string): Promise<ChatReply> {
    if (!this.connectat) {
      throw new Error('ApiAdapter: cap endpoint configurat (no connectat).');
    }
    // En connectar-se, la crida aniria aquí (mai amb clau al client):
    // const res = await fetch(this.endpoint, { method: 'POST', body: JSON.stringify({ prompt, history }) });
    void history;
    void prompt;
    throw new Error('ApiAdapter: crida pendent d’implementar (fase backend).');
  }
}
