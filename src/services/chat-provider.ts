export interface ChatMessage { role: 'user' | 'assistant'; text: string }
export interface ChatProvider { reply(question: string): Promise<string> }

export interface ChatCopy {
  about: string;
  process: string;
  pending: string;
  politicalGuard: string;
  legalGuard: string;
  unknown: string;
}

/** The mock responds only with supplied public-page copy; it does not retain the conversation. */
export class MockChatProvider implements ChatProvider {
  constructor(private readonly copy: ChatCopy) {}

  async reply(question: string): Promise<string> {
    const normalized = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (/persuad|convenc|recoman|recommend|uneix|unet|unirme|unirse|secundar|apoya|apoyar|particip|deberia|deberias|debo|deberian|hauria|hauries|haurieu|lluita|lucha|vota|votar/.test(normalized)) {
      return this.copy.politicalGuard;
    }
    if (/asesoramiento|asesoria|assessorament|dret|drets|derecho|derechos|legal|juridic|demanda|denunci|abogado|advocat|tribunal|sancion|obligacion|obligacio|ley|llei/.test(normalized)) {
      return this.copy.legalGuard;
    }
    if (/comision|comissio|quienes sois|qui sou|que es la comision|que es la comissio/.test(normalized)) return this.copy.about;
    if (/procedimiento|procediment|requisitos|requisits/.test(normalized)) return this.copy.pending;
    if (/convocatoria|convocatoria|huelga|vaga|fecha|data|calendario|calendari/.test(normalized)) return this.copy.process;
    return this.copy.unknown;
  }
}

/** Server-only API contract. No credential or API key is accepted in browser code. */
export class ApiChatProvider implements ChatProvider {
  async reply(question: string): Promise<string> {
    const response = await fetch('/api/chat', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question }),
    });
    if (!response.ok) throw new Error('Chat API request failed.');
    const payload = await response.json() as { answer?: string };
    if (!payload.answer) throw new Error('Chat API returned no answer.');
    return payload.answer;
  }
}
