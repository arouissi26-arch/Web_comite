import { describe, expect, it } from "vitest";
import { computeHeroState, splitRemaining, stampFor, formatDate } from "./hero-state";
import type { VagaLike } from "./hero-state";

/** Instantes con offset de Madrid explícito (verano +02:00, invierno +01:00). */
const vaga = (over: Partial<VagaLike> = {}): VagaLike => ({
  id: "v",
  title: "Vaga",
  state: "convocada",
  startsAt: "2026-12-17T08:00:00+01:00",
  endsAt: "2026-12-17T21:00:00+01:00",
  convocant: "Sindicat d'Estudiants",
  ...over,
});

const at = (iso: string): Date => new Date(iso);

describe("computeHeroState", () => {
  it("sin convocatorias no fabrica cuenta atrás", () => {
    const s = computeHeroState(at("2026-12-01T10:00:00+01:00"), []);
    expect(s.kind).toBe("sense_convocatoria");
    if (s.kind === "sense_convocatoria") expect(s.lastUpdated).toMatch(/T/);
  });

  it("cuenta los días y horas que faltan", () => {
    const s = computeHeroState(at("2026-12-06T04:00:00+01:00"), [vaga()]);
    expect(s.kind).toBe("programada");
    if (s.kind === "programada") {
      expect(s.days).toBe(11);
      expect(s.hours).toBe(4);
    }
  });

  it("pasa a urgent en la ventana de 48 h", () => {
    const s = computeHeroState(at("2026-12-15T09:00:00+01:00"), [vaga()]);
    expect(s.kind).toBe("urgent");
  });

  it("sigue programada justo antes del umbral de 48 h", () => {
    // 17/12 08:00 menos 48 h = 15/12 08:00. Un minuto después ya es urgent.
    const s = computeHeroState(at("2026-12-15T07:59:00+01:00"), [vaga()]);
    expect(s.kind).toBe("programada");
  });

  it("es urgent en el umbral exacto y después", () => {
    expect(computeHeroState(at("2026-12-15T08:00:00+01:00"), [vaga()]).kind).toBe("urgent");
    expect(computeHeroState(at("2026-12-15T08:01:00+01:00"), [vaga()]).kind).toBe("urgent");
  });

  it("en el instante de inicio pasa a en_curs (la urgencia ya no informa)", () => {
    const s = computeHeroState(at("2026-12-17T08:00:00+01:00"), [vaga()]);
    expect(s.kind).toBe("en_curs");
  });

  it("tras el fin pasa a finalitzada", () => {
    const s = computeHeroState(at("2026-12-18T09:00:00+01:00"), [vaga()]);
    expect(s.kind).toBe("finalitzada");
  });

  it("sin endsAt asume un día de duración", () => {
    const v = vaga({ endsAt: undefined });
    expect(computeHeroState(at("2026-12-17T20:00:00+01:00"), [v]).kind).toBe("en_curs");
    expect(computeHeroState(at("2026-12-18T08:01:00+01:00"), [v]).kind).toBe("finalitzada");
  });

  it("una pendiente no muestra cifra aunque falte poco", () => {
    const s = computeHeroState(at("2026-12-16T10:00:00+01:00"), [vaga({ state: "pendent" })]);
    expect(s.kind).toBe("pendent");
  });

  it("informa de la cancelación en lugar de saltar a la siguiente", () => {
    const s = computeHeroState(at("2026-12-10T10:00:00+01:00"), [
      vaga({ id: "a", state: "cancelada" }),
      vaga({ id: "b", startsAt: "2027-02-01T08:00:00+01:00" }),
    ]);
    expect(s.kind).toBe("programada"); // hay una futura válida más adelante
    const only = computeHeroState(at("2026-12-10T10:00:00+01:00"), [
      vaga({ state: "cancelada" }),
    ]);
    expect(only.kind).toBe("cancellada");
  });

  it("elige la más próxima, no la primera del array", () => {
    const s = computeHeroState(at("2026-12-10T10:00:00+01:00"), [
      vaga({ id: "lejana", startsAt: "2027-03-01T08:00:00+01:00" }),
      vaga({ id: "cercana", startsAt: "2026-12-20T08:00:00+01:00" }),
    ]);
    expect(s.kind).toBe("programada");
    if (s.kind === "programada") expect(s.vaga.id).toBe("cercana");
  });

  /**
   * Cambio de hora: 25/10/2026 a las 03:00 se pasa de +02:00 a +01:00.
   * La vaga es el 17/12 (invierno). La cuenta debe salir de los instantes
   * reales, no de restar "días de calendario".
   */
  it("atraviesa el cambio de hora de octubre sin desviarse una hora", () => {
    // Del 24/10 12:00 (+02:00) al 17/12 08:00 (+01:00):
    // 53 días y 21 h contando el salto de las 03:00 del 25/10.
    const s = computeHeroState(at("2026-10-24T12:00:00+02:00"), [vaga()]);
    expect(s.kind).toBe("programada");
    if (s.kind === "programada") {
      expect(s.days).toBe(53);
      expect(s.hours).toBe(21);
    }
  });

  it("atraviesa el cambio de hora de marzo en el otro sentido", () => {
    // Vaga de verano: 2027-06-10 08:00 (+02:00) desde 2027-03-01 00:00 (+01:00).
    const summer = vaga({
      startsAt: "2027-06-10T08:00:00+02:00",
      endsAt: "2027-06-10T22:00:00+02:00",
    });
    const s = computeHeroState(at("2027-03-01T00:00:00+01:00"), [summer]);
    expect(s.kind).toBe("programada");
    if (s.kind === "programada") {
      // 101 días y 7 h según instantes reales (una hora "menos" por el salto).
      expect(s.days).toBe(101);
      expect(s.hours).toBe(7);
    }
  });

  it("es determinista: mismo instante, mismo resultado", () => {
    const d = at("2026-12-10T10:00:00+01:00");
    expect(computeHeroState(d, [vaga()])).toEqual(computeHeroState(d, [vaga()]));
  });
});

describe("splitRemaining", () => {
  it("trunca a minutos y no muestra negativos", () => {
    expect(splitRemaining(59_999)).toEqual({ days: 0, hours: 0 });
    expect(splitRemaining(3_600_000)).toEqual({ days: 0, hours: 1 });
    expect(splitRemaining(25 * 3_600_000)).toEqual({ days: 1, hours: 1 });
    expect(splitRemaining(-5000)).toEqual({ days: 0, hours: 0 });
  });
});

describe("stampFor", () => {
  it("asigna el sello de cada estado", () => {
    expect(stampFor({ kind: "urgent", vaga: vaga(), msLeft: 1, days: 0, hours: 1 })).toBe("urgent");
    expect(stampFor({ kind: "en_curs", vaga: vaga() })).toBe("en_curs");
    expect(stampFor({ kind: "finalitzada", vaga: vaga() })).toBe("finalitzada");
  });
});

describe("formatDate", () => {
  it("formatea en Europe/Madrid aunque el proceso esté en otra zona", () => {
    expect(formatDate("2026-12-16T23:30:00+00:00", "ca")).toBe("17 de desembre del 2026");
    expect(formatDate("2026-12-16T23:30:00+00:00", "es")).toBe("17 de diciembre de 2026");
  });
});
