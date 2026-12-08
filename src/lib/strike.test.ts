/**
 * strike.test.ts — tests de la máquina de estados.
 *
 * Lo que estos tests protegen, en orden de gravedad:
 *  1. Que la web no diga «en curso» ni «finalizada» el día equivocado (el fallo
 *     de cambio de hora es de una noche entera, no de un píxel).
 *  2. Que la urgencia dure exactamente 48 h.
 *  3. Que una anulación sin fuente NO se publique como anulación.
 *  4. Que el contador nunca muestre negativos ni segundos.
 */
import { describe, expect, it } from 'vitest';
import {
  countdownParts,
  countdownText,
  computeHeroState,
  getStrikeState,
  countdownFigure,
  madridDay,
  msUntilStart,
  type StrikeEdict,
} from './strike';

const edict = (over: Partial<StrikeEdict> = {}): StrikeEdict => ({
  startsAt: '2027-03-11T08:00:00+01:00',
  endsAt: '2027-03-11T23:59:00+01:00',
  convenedBy: "Sindicat d'Estudiants dels Països Catalans",
  verifiedAt: '2026-12-01T10:00:00+01:00',
  ...over,
});

describe('madridDay', () => {
  it('usa el día civil de Madrid, no el de UTC', () => {
    // 23:30 en Madrid del 9 de diciembre = 22:30 UTC del día 9.
    expect(madridDay(new Date('2026-12-09T23:30:00+01:00'))).toBe('2026-12-09');
  });

  it('no adelanta el día en verano con el desfase +02:00', () => {
    expect(madridDay(new Date('2027-07-01T00:30:00+02:00'))).toBe('2027-07-01');
  });

  it('el cambio de hora de octubre no desplaza el día', () => {
    // 2026: el cambio fue la madrugada del 25 de octubre.
    expect(madridDay(new Date('2026-10-24T23:55:00+02:00'))).toBe('2026-10-24');
    expect(madridDay(new Date('2026-10-25T23:55:00+01:00'))).toBe('2026-10-25');
  });
});

describe('getStrikeState', () => {
  it('sin convocatoria devuelve none', () => {
    expect(getStrikeState(null, new Date('2026-12-07T12:00:00+01:00'))).toBe('none');
  });

  it('programada cuando falta más de 48 h', () => {
    const now = new Date('2026-12-07T12:00:00+01:00');
    expect(getStrikeState(edict(), now)).toBe('scheduled');
  });

  it('urgente exactamente a 48 h del inicio (borde inclusive)', () => {
    // Inicio 11 mar 08:00 +01:00 → 48 h antes = 9 mar 08:00 +01:00.
    // El umbral es `<=`: a las 08:00 en punto ya es urgente.
    expect(getStrikeState(edict(), new Date('2027-03-09T08:00:00+01:00'))).toBe('urgent');
  });

  it('programada un minuto antes del umbral', () => {
    // 08:01 del día 9 = 47 h 59 min → urgente… por eso el caso «fuera» es 07:59.
    expect(getStrikeState(edict(), new Date('2027-03-09T07:59:00+01:00'))).toBe('scheduled');
  });

  it('en curso desde las 00:00 del día de la huelga', () => {
    // La huelga empieza a las 08:00, pero a las 00:30 del mismo día ya es «hoy».
    expect(getStrikeState(edict(), new Date('2027-03-11T00:30:00+01:00'))).toBe('ongoing');
  });

  it('sigue en curso a las 23:50 del último día', () => {
    expect(getStrikeState(edict(), new Date('2027-03-11T23:50:00+01:00'))).toBe('ongoing');
  });

  it('finalizada al día siguiente', () => {
    expect(getStrikeState(edict(), new Date('2027-03-12T00:10:00+01:00'))).toBe('finished');
  });

  it('pendiente manda sobre el cálculo temporal', () => {
    // Aunque falte un año, si no está ratificada es pendiente.
    expect(getStrikeState(edict({ confirmed: false }), new Date('2026-12-07T12:00:00+01:00'))).toBe(
      'pending',
    );
  });

  it('cancelada necesita fuente; sin fuente NO es cancelada', () => {
    const now = new Date('2026-10-20T12:00:00+02:00');
    const c = edict({
      startsAt: '2026-10-22T08:00:00+02:00',
      endsAt: '2026-10-22T23:59:00+02:00',
      cancelled: true,
    });
    expect(getStrikeState(c, now)).not.toBe('cancelled');
    expect(getStrikeState({ ...c, cancelledSource: 'https://example.org/x' }, now)).toBe(
      'cancelled',
    );
  });

  it('fecha corrupta degrada a none, no a un estado inventado', () => {
    expect(getStrikeState(edict({ startsAt: 'no-es-una-fecha' }), new Date())).toBe('none');
  });
});

describe('cambio de hora', () => {
  it('una vaga el día del cambio de octubre sigue contando el día correcto', () => {
    const d = edict({
      startsAt: '2026-10-25T08:00:00+02:00', // antes del cambio (03:00 → 02:00)
      endsAt: '2026-10-25T23:59:00+01:00', // después: el desfase cambia
      verifiedAt: '2026-10-20T10:00:00+02:00',
    });
    expect(getStrikeState(d, new Date('2026-10-25T09:00:00+01:00'))).toBe('ongoing');
    expect(getStrikeState(d, new Date('2026-10-26T00:30:00+01:00'))).toBe('finished');
  });

  it('una vaga de marzo (cambio a +02:00) cuenta las horas reales, no las de reloj', () => {
    /* Del 27 a las 23:30 (+01:00) al 28 a las 09:00 (+02:00) hay 8 h 30 min
       REALES, no 9 h 30: la hora que se adelanta se descuenta. Con un cálculo
       de «horas de reloj» saldrían 9,5 h y el umbral de 48 h se desplazaría.
       Por eso se comparan instantes absolutos (Date.parse) y no componentes. */
    const d = edict({
      startsAt: '2027-03-28T09:00:00+02:00',
      endsAt: '2027-03-28T20:00:00+02:00',
    });
    const remaining = msUntilStart(d, new Date('2027-03-27T23:30:00+01:00'));
    expect(remaining).toBe(8.5 * 3600 * 1000);
    // A 8,5 h del inicio ya está en urgencia (<48 h).
    expect(getStrikeState(d, new Date('2027-03-27T23:30:00+01:00'))).toBe('urgent');
    // Y a las 07:00 del día de la huelga ya es «en curso» (mismo día civil).
    expect(getStrikeState(d, new Date('2027-03-28T07:00:00+02:00'))).toBe('ongoing');
  });
});

describe('countdownParts', () => {
  it('no produce negativos', () => {
    const p = countdownParts(-5000);
    expect(p.days).toBe(0);
    expect(p.hours).toBe(0);
    expect(p.minutes).toBe(0);
  });

  it('redondea minutos hacia arriba para no mostrar 0 min con tiempo restante', () => {
    expect(countdownParts(1000).minutes).toBe(1);
    expect(countdownParts(61_000).minutes).toBe(2);
  });

  it('descompone un día y medio sin segundos', () => {
    const p = countdownParts(36 * 3600 * 1000);
    expect(p).toMatchObject({ days: 1, hours: 12, minutes: 0 });
    expect('seconds' in p).toBe(false);
  });
});

describe('countdownText', () => {
  const t = {
    day: ['dia', 'dies'],
    hour: ['hora', 'hores'],
    minute: ['minut', 'minuts'],
  } as const;
  const labels = { day: [...t.day], hour: [...t.hour], minute: [...t.minute] } as unknown as {
    day: [string, string];
    hour: [string, string];
    minute: [string, string];
  };

  it('concuerda en singular', () => {
    expect(countdownText(countdownParts(36 * 3600 * 1000 - 1000), labels)).toBe('1 dia i 12 hores');
  });

  it('concuerda en plural', () => {
    expect(countdownText(countdownParts(3 * 24 * 3600 * 1000), labels)).toBe('3 dies');
  });

  it('cuando faltan minutos no menciona días', () => {
    expect(countdownText(countdownParts(10 * 60 * 1000), labels)).toBe('10 minuts');
  });
});

describe('computeHeroState', () => {
  it('sin convocatoria conserva la última verificación si existe', () => {
    expect(computeHeroState(null, new Date())).toEqual({ kind: 'none', verifiedAt: null });
  });

  it('urgent viaja con msRemaining y datos de la convocatoria', () => {
    const now = new Date('2026-12-08T12:00:00+01:00');
    const urgentEdict = edict({
      startsAt: '2026-12-09T08:00:00+01:00',
      endsAt: '2026-12-09T23:59:00+01:00',
    });
    const h = computeHeroState(urgentEdict, now);
    expect(h.kind).toBe('urgent');
    if (h.kind === 'urgent') {
      // 20 h exactas hasta el inicio. Se compara contra el MISMO edict, no
      // contra el del módulo (una aserción anterior comparaba objetos distintos
      // y pasaba por casualidad).
      expect(h.msRemaining).toBe(20 * 3600 * 1000);
      expect(h.msRemaining).toBe(msUntilStart(urgentEdict, now));
      expect(h.convenedBy).toContain('Sindicat');
    }
  });

  it('cancelled siempre llega con fuente no vacía', () => {
    const h = computeHeroState(
      edict({ cancelled: true, cancelledSource: 'https://example.org/c' }),
      new Date('2026-12-07T12:00:00+01:00'),
    );
    expect(h.kind).toBe('cancelled');
    if (h.kind === 'cancelled') expect(h.cancelledSource).not.toBe('');
  });
});

describe('countdownFigure (cifra del cartel)', () => {
  it('con varios días, cuenta días', () => {
    const f = countdownFigure(countdownParts(93 * 1440 * 60_000 + 7 * 3_600_000));
    expect(f).toEqual({ text: '93', digits: 2, unit: 'day' });
  });

  it('con menos de 24 h, cuenta horas y nunca dice «0 dies»', () => {
    const f = countdownFigure(countdownParts(20 * 3_600_000));
    expect(f).toEqual({ text: '20', digits: 2, unit: 'hour' });
  });

  it('en la última hora, sigue en horas hasta el inicio', () => {
    expect(countdownFigure(countdownParts(59 * 60_000)).unit).toBe('hour');
    expect(countdownFigure(countdownParts(59 * 60_000)).text).toBe('0');
  });

  it('las tres cifras de días mantienen su ancho', () => {
    expect(countdownFigure(countdownParts(365 * 1440 * 60_000)).digits).toBe(3);
  });
});
