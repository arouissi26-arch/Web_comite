import { describe, expect, it } from 'vitest';
import { computeHeroState, countdownParts, formatCountdownText, type VagaForState } from './hero-state';

const event = (overrides: Partial<VagaForState> = {}): VagaForState => ({
  id: 'vaga-test', status: 'called',
  startAt: '2026-05-10T12:00:00+02:00', endAt: '2026-05-10T14:00:00+02:00',
  updatedAt: '2026-05-01T10:00:00+02:00', ...overrides,
});

const countdownCopy = {
  timeLeft: 'Falten', conjunction: 'i', day: 'dia', days: 'dies',
  hour: 'hora', hours: 'hores', minute: 'minut', minutes: 'minuts',
};

describe('computeHeroState', () => {
  it('returns no-convocation without fabricating a countdown', () => {
    expect(computeHeroState(new Date('2026-05-01T10:00:00Z'), [])).toEqual({ type: 'sense_convocatoria' });
  });

  it('marks a future event urgent only inside the 48-hour window', () => {
    const target = event({ startAt: '2026-05-03T12:00:00+02:00' });
    expect(computeHeroState(new Date('2026-05-01T10:00:00Z'), [target]).type).toBe('programada');
    expect(computeHeroState(new Date('2026-05-01T10:01:00Z'), [target]).type).toBe('urgent');
  });

  it('resolves active, finished and cancelled events as discriminated states', () => {
    const now = new Date('2026-05-10T12:30:00+02:00');
    expect(computeHeroState(now, [event()]).type).toBe('en_curs');
    expect(computeHeroState(new Date('2026-05-10T14:30:00+02:00'), [event()]).type).toBe('finalitzada');
    expect(computeHeroState(now, [event({ status: 'cancelled' })]).type).toBe('cancellada');
  });

  it('compares instants correctly across the spring daylight-saving transition', () => {
    const beforeJump = new Date('2026-03-29T00:30:00Z');
    const afterJumpEvent = event({
      startAt: '2026-03-29T04:00:00+02:00',
      endAt: '2026-03-29T05:00:00+02:00',
    });
    const state = computeHeroState(beforeJump, [afterJumpEvent]);
    expect(state.type).toBe('urgent');
    if (state.type === 'urgent') expect(state.remainingMinutes).toBe(90);
  });

  it('distinguishes the two repeated local times at the autumn transition', () => {
    const firstTwoThirty = event({
      startAt: '2026-10-25T02:30:00+02:00', endAt: '2026-10-25T03:00:00+01:00',
    });
    const secondTwoThirty = event({
      startAt: '2026-10-25T02:30:00+01:00', endAt: '2026-10-25T03:00:00+01:00',
    });
    const now = new Date('2026-10-25T00:15:00Z');
    const state = computeHeroState(now, [firstTwoThirty, secondTwoThirty]);
    expect(state.type).toBe('urgent');
    if (state.type === 'urgent') expect(state.vaga.startAt).toBe(firstTwoThirty.startAt);
  });
});

describe('countdown formatting', () => {
  it('uses whole minutes, never seconds', () => {
    expect(countdownParts(3 * 1440 + 4 * 60 + 59)).toEqual({ days: 3, hours: 4, minutes: 59 });
    expect(formatCountdownText(3 * 1440 + 4 * 60 + 59, countdownCopy)).toBe('Falten 3 dies i 4 hores');
    expect(formatCountdownText(61, countdownCopy)).toBe('Falten 1 hora i 1 minut');
  });
});
