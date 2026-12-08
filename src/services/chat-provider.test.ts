import { describe, expect, it } from 'vitest';
import { MockChatProvider } from './chat-provider';

const copy = {
  about: 'committee facts', process: 'published procedure', pending: 'pending details',
  politicalGuard: 'no political advice', legalGuard: 'no legal advice', unknown: 'not published',
};

describe('MockChatProvider', () => {
  const provider = new MockChatProvider(copy);

  it('uses only the informational snippets for published questions', async () => {
    await expect(provider.reply('Qui sou?')).resolves.toBe(copy.about);
    await expect(provider.reply('Quin és el procediment del centre?')).resolves.toBe(copy.pending);
    await expect(provider.reply('¿Hay una convocatoria publicada?')).resolves.toBe(copy.process);
  });

  it('refuses political persuasion in Catalan and Spanish', async () => {
    await expect(provider.reply('Hauria de fer vaga?')).resolves.toBe(copy.politicalGuard);
    await expect(provider.reply('He de participar en aquesta vaga?')).resolves.toBe(copy.politicalGuard);
    await expect(provider.reply('¿Debería unirme a la huelga?')).resolves.toBe(copy.politicalGuard);
    await expect(provider.reply('¿Debo participar en esta huelga?')).resolves.toBe(copy.politicalGuard);
  });

  it('refuses legal advice and does not make up unknown facts', async () => {
    await expect(provider.reply('¿Cuáles son mis derechos?')).resolves.toBe(copy.legalGuard);
    await expect(provider.reply('What is the secret timetable?')).resolves.toBe(copy.unknown);
  });
});
