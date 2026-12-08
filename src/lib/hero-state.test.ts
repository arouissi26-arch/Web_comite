/**
 * Tests de la MÀQUINA D'ESTATS DEL HERO (funció pura).
 * Dates naive en hora de Madrid; els resultats no depenen de la TZ local.
 * Executar: npm test
 */
import { describe, expect, it } from 'vitest';
import { computeHeroState, type VagaInput } from './hero-state';

const NOW = new Date('2026-12-05T10:00:00Z'); // 11:00 a Madrid (hivern)

function vaga(over: Partial<VagaInput> = {}): VagaInput {
  return {
    id: 'v',
    inici: '2026-12-12T09:00',
    fi: '2026-12-12T17:00',
    ...over,
  };
}

describe('computeHeroState', () => {
  it('sense vagues → sense', () => {
    const r = computeHeroState(NOW, []);
    expect(r.state).toBe('sense');
    expect(r.vaga).toBeNull();
    expect(r.urgent).toBe(false);
  });

  it('vaga futura a >48 h → programada (no urgent)', () => {
    const r = computeHeroState(NOW, [vaga()]); // 7 dies enrere
    expect(r.state).toBe('programada');
    expect(r.urgent).toBe(false);
    expect(r.targetUtc).not.toBeNull();
    // 12/12 09:00 Madrid = 08:00 UTC → 7 dies - 2 h = 10080 - 120 min
    expect(r.minutesLeft).toBe(10_080 - 120);
  });

  it('vaga futura a <48 h → urgent + flag urgent', () => {
    const r = computeHeroState(NOW, [vaga({ inici: '2026-12-07T09:00' })]);
    expect(r.state).toBe('urgent');
    expect(r.urgent).toBe(true);
    expect(r.minutesLeft).toBeLessThan(48 * 60);
  });

  it('vaga en curs (inici passat, fi futura) → encurs', () => {
    const r = computeHeroState(NOW, [
      vaga({ inici: '2026-12-05T09:00', fi: '2026-12-05T17:00' }),
    ]);
    expect(r.state).toBe('encurs');
    expect(r.urgent).toBe(false);
  });

  it('tot passat → finalitzada amb l’última', () => {
    const r = computeHeroState(NOW, [
      vaga({ inici: '2026-11-10T09:00', fi: '2026-11-10T17:00' }),
      vaga({ inici: '2026-11-20T09:00', fi: '2026-11-20T17:00' }),
    ]);
    expect(r.state).toBe('finalitzada');
    expect(r.vaga?.inici).toBe('2026-11-20T09:00');
  });

  it('cancelada futura → cancelada (informa, no amaga)', () => {
    const r = computeHeroState(NOW, [vaga({ cancelada: true })]);
    expect(r.state).toBe('cancelada');
    expect(r.urgent).toBe(false);
  });

  it('confirmada guanya a cancelada i a passades', () => {
    const r = computeHeroState(NOW, [
      vaga({ inici: '2026-11-01T09:00', fi: '2026-11-01T17:00' }),
      vaga({ id: 'c', cancelada: true }),
      vaga({ id: 'ok' }),
    ]);
    expect(r.state).toBe('programada');
    expect(r.vaga?.id).toBe('ok');
  });

  it('només pents (sense confirmar) → sense: sense compte fabricat', () => {
    const r = computeHeroState(NOW, [vaga({ pendent: true })]);
    expect(r.state).toBe('sense');
    expect(r.targetUtc).toBeNull();
    expect(r.minutesLeft).toBeNull();
  });

  it('pendent no guanya a una confirmada futura', () => {
    const r = computeHeroState(NOW, [
      vaga({ id: 'p', pendent: true, inici: '2026-12-06T09:00' }),
      vaga({ id: 'ok' }),
    ]);
    expect(r.state).toBe('programada');
    expect(r.vaga?.id).toBe('ok');
  });

  it('resolució de minuts (no segons)', () => {
    const r = computeHeroState(NOW, [vaga({ inici: '2026-12-05T11:30' })]);
    expect(r.minutesLeft).toBe(30);
  });
});
