export type SubscriptionResult = 'pending' | 'confirmed' | 'error' | 'unsubscribed';

export interface SubscriptionService {
  requestConfirmation(email: string, consent: boolean): Promise<SubscriptionResult>;
  confirm(token: string): Promise<SubscriptionResult>;
  unsubscribe(token: string): Promise<SubscriptionResult>;
}

/** Local mock: deliberately does not persist or transmit an address. */
export class MockSubscriptionService implements SubscriptionService {
  async requestConfirmation(_email: string, consent: boolean): Promise<SubscriptionResult> {
    return consent ? 'pending' : 'error';
  }
  async confirm(_token: string): Promise<SubscriptionResult> { return 'confirmed'; }
  async unsubscribe(_token: string): Promise<SubscriptionResult> { return 'unsubscribed'; }
}

/** Contract only. A server endpoint must implement this adapter; no client key is accepted. */
export class ApiSubscriptionService implements SubscriptionService {
  async requestConfirmation(email: string, consent: boolean): Promise<SubscriptionResult> {
    const response = await fetch('/api/subscriptions', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, consent }),
    });
    if (!response.ok) return 'error';
    const payload = await response.json() as { status?: SubscriptionResult };
    return payload.status ?? 'error';
  }
  async confirm(token: string): Promise<SubscriptionResult> {
    const response = await fetch('/api/subscriptions/confirm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) });
    if (!response.ok) return 'error';
    const payload = await response.json() as { status?: SubscriptionResult };
    return payload.status ?? 'error';
  }
  async unsubscribe(token: string): Promise<SubscriptionResult> {
    const response = await fetch('/api/subscriptions/unsubscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) });
    if (!response.ok) return 'error';
    const payload = await response.json() as { status?: SubscriptionResult };
    return payload.status ?? 'error';
  }
}
