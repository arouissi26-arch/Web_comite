export interface ContactMessage { name: string; email: string; message: string }
export interface ContactService { send(message: ContactMessage): Promise<'sent' | 'error'> }

/** Demonstration service: validates the payload in memory and does not persist or transmit it. */
export class MockContactService implements ContactService {
  async send(message: ContactMessage): Promise<'sent' | 'error'> {
    return message.name.trim() && message.message.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(message.email) ? 'sent' : 'error';
  }
}
