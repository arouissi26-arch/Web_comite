import { describe, it, expect } from "vitest";
import {
  computeHeroState,
  countdownSentence,
  figureFor,
  formatDateLabel,
  formatStamp,
  madridParts,
  toCountdown,
} from "../src/lib/hero-state";

const v = (over: Partial<Parameters<typeof computeHeroState>[1][number]> & { id: string }) => ({
  status: "convocada" as const,
  startsAt: "2026-12-19T08:00:00+01:00",
  title: "Vaga estudiantil",
  organiser: "Sindicat d'Estudiants",
  verifiedAt: "2026-12-07T18:40:00+01:00",
  ...over,
});

const NOW = "2026-12-07T12:00:00+01:00";

describe("toCountdown", () => {
  it("redondea hacia arriba: a 90 s faltan 2 minutos, no 1", () => {
    const c = toCountdown(Date.parse(NOW) + 90_000, Date.parse(NOW));
    expect(c.minutes).toBe(2);
    expect(c.totalMinutes).toBe(2);
  });

  it("nunca devuelve negativos", () => {
    const c = toCountdown(Date.parse(NOW) - 10_000, Date.parse(NOW));
    expect(c.totalMinutes).toBe(0);
    expect(c.days).toBe(0);
  });

  it("descompone días, horas y minutos", () => {
    const c = toCountdown(Date.parse(NOW) + ((2 * 24 + 5) * 60 + 30) * 60_000, Date.parse(NOW));
    expect([c.days, c.hours, c.minutes]).toEqual([2, 5, 30]);
  });
});

describe("computeHeroState", () => {
  it("sin convocatorias → sense_convocatoria y sin cuenta atrás", () => {
    const s = computeHeroState(NOW, []);
    expect(s.kind).toBe("sense_convocatoria");
    expect("countdown" in s).toBe(false);
  });

  it("una convocatoria a 12 días → programada", () => {
    const s = computeHeroState(NOW, [v({ id: "a" })]);
    expect(s.kind).toBe("programada");
    // Del 7 a las 12:00 al 19 a las 08:00 hay 11 días y 20 h.
    if (s.kind === "programada") expect(s.countdown.days).toBe(11);
  });

  it("a 47 h → urgent y el cartel se invierte", () => {
    const s = computeHeroState("2026-12-17T09:00:00+01:00", [v({ id: "a" })]);
    expect(s.kind).toBe("urgent");
  });

  it("a 49 h → programada (el umbral es 48 h exactas)", () => {
    const s = computeHeroState("2026-12-17T07:00:00+01:00", [v({ id: "a" })]);
    expect(s.kind).toBe("programada");
  });

  it("una vaga en marcha gana a una futura más lejana", () => {
    const s = computeHeroState(NOW, [
      v({
        id: "live",
        startsAt: "2026-12-07T08:00:00+01:00",
        endsAt: "2026-12-07T18:00:00+01:00",
        status: "en-curs",
      }),
      v({ id: "next", startsAt: "2027-01-20T08:00:00+01:00" }),
    ]);
    expect(s.kind).toBe("en_curs");
    if (s.kind === "en_curs") expect(s.vaga.id).toBe("live");
  });

  it("si la vaga en curso ya está, manda la de hoy aunque haya otra en 40 h", () => {
    const s = computeHeroState(NOW, [
      v({
        id: "live",
        startsAt: "2026-12-07T08:00:00+01:00",
        endsAt: "2026-12-07T18:00:00+01:00",
        status: "en-curs",
      }),
      v({ id: "next", startsAt: "2026-12-08T10:00:00+01:00" }),
    ]);
    expect(s.kind).toBe("en_curs");
  });

  it("vaga terminada hace 3 días → finalitzada", () => {
    const s = computeHeroState(NOW, [
      v({
        id: "old",
        startsAt: "2026-12-04T08:00:00+01:00",
        endsAt: "2026-12-04T18:00:00+01:00",
        status: "finalitzada",
      }),
    ]);
    expect(s.kind).toBe("finalitzada");
  });

  it("vaga terminada hace 90 días → no es noticia", () => {
    const s = computeHeroState(NOW, [
      v({
        id: "old",
        startsAt: "2026-09-04T08:00:00+01:00",
        endsAt: "2026-09-04T18:00:00+01:00",
        status: "finalitzada",
      }),
    ]);
    expect(s.kind).toBe("sense_convocatoria");
  });

  it("cancelada reciente → cancellada", () => {
    const s = computeHeroState(NOW, [
      v({ id: "x", startsAt: "2026-12-02T08:00:00+01:00", status: "cancelada" }),
    ]);
    expect(s.kind).toBe("cancellada");
  });

  it("una cancelada no tapa una convocatoria futura", () => {
    const s = computeHeroState(NOW, [
      v({ id: "x", startsAt: "2026-12-02T08:00:00+01:00", status: "cancelada" }),
      v({ id: "f", startsAt: "2027-02-02T08:00:00+01:00" }),
    ]);
    expect(s.kind).toBe("programada");
  });

  it("ignora fechas inválidas sin romperse", () => {
    const s = computeHeroState(NOW, [v({ id: "bad", startsAt: "no-es-una-fecha" })]);
    expect(s.kind).toBe("sense_convocatoria");
  });

  it("acepta Date, ISO y epoch indistintamente", () => {
    const iso = computeHeroState(NOW, [v({ id: "a" })]).kind;
    const date = computeHeroState(new Date(NOW), [v({ id: "a" })]).kind;
    const ms = computeHeroState(Date.parse(NOW), [v({ id: "a" })]).kind;
    expect([iso, date, ms]).toEqual(["programada", "programada", "programada"]);
  });
});

describe("horario de verano e invierno (Europe/Madrid)", () => {
  it("en enero la hora local es +01:00", () => {
    const p = madridParts("2026-01-15T12:00:00Z");
    expect(p.hour).toBe(13);
  });

  it("en julio la hora local es +02:00", () => {
    const p = madridParts("2026-07-15T12:00:00Z");
    expect(p.hour).toBe(14);
  });

  it("en el cambio de marzo (2026-03-29) el salto es a las 02:00 locales", () => {
    // 00:59 UTC = 01:59 CET (invierno)
    expect(madridParts("2026-03-29T00:59:00Z").hour).toBe(1);
    // 01:00 UTC = 03:00 CEST (verano): las 02:00 locales no existen
    expect(madridParts("2026-03-29T01:00:00Z").hour).toBe(3);
  });

  it("en el cambio de octubre (2026-10-25) las 02:00 se repiten", () => {
    // 00:30 UTC = 02:30 CEST; 01:30 UTC = 02:30 CET
    const first = madridParts("2026-10-25T00:30:00Z");
    const second = madridParts("2026-10-25T01:30:00Z");
    expect([first.hour, first.minute]).toEqual([2, 30]);
    expect([second.hour, second.minute]).toEqual([2, 30]);
  });

  it("una vaga en la noche del cambio dura las horas reales, no 23 ni 25", () => {
    const start = "2026-10-24T22:00:00+02:00";
    const end = "2026-10-25T06:00:00+01:00";
    // 22:00 CEST → 06:00 CET: 8 h de reloj, 9 h reales (una hora repetida).
    const hours = (Date.parse(end) - Date.parse(start)) / 3_600_000;
    expect(hours).toBe(9);
  });
});

describe("formato", () => {
  /* El contrato completo, no solo «contiene el día»: la primera versión
     componía los literales de `formatToParts` a mano y producía
     «ds.. 19 de de desembre» — dos erratas que una aserción laxa no ve. */
  it("etiqueta de fecha en catalán, exacta", () => {
    expect(formatDateLabel("ca", "2026-12-19T08:00:00+01:00")).toBe("ds. 19 de desembre, 08:00");
  });

  it("etiqueta de fecha en castellano, exacta", () => {
    expect(formatDateLabel("es", "2026-12-19T08:00:00+01:00")).toBe("sáb. 19 de diciembre, 08:00");
  });

  it("la fecha se calcula en Europe/Madrid, no en UTC", () => {
    // 23:30 UTC del 19 son las 00:30 del 20 en Madrid (CET, +1). Si la fecha
    // se calculara en UTC, saldría «19 de desembre, 23:30».
    expect(formatDateLabel("ca", "2026-12-19T23:30:00Z")).toContain("20 de desembre");
    expect(formatDateLabel("ca", "2026-12-19T23:30:00Z")).toContain("00:30");
  });

  it("sello de fecha sin segundos", () => {
    expect(formatStamp("2026-12-07T18:40:59+01:00")).toBe("07/12/2026, 18:40");
  });

  it("frase accesible: días y horas", () => {
    const c = toCountdown(Date.parse("2026-12-19T08:00:00+01:00"), Date.parse(NOW));
    expect(countdownSentence(c, "ca")).toBe("Falten 11 dies i 20 hores");
  });

  it("frase accesible en singular", () => {
    const c = { days: 1, hours: 1, minutes: 0, totalMinutes: 1500 };
    expect(countdownSentence(c, "ca")).toBe("Falten 1 dia i 1 hora");
    expect(countdownSentence(c, "es")).toBe("Faltan 1 día y 1 hora");
  });

  it("la cifra usa horas cuando queda menos de un día", () => {
    expect(figureFor({ days: 0, hours: 7, minutes: 30, totalMinutes: 450 })).toEqual({
      figure: "07",
      unit: "h",
    });
    expect(figureFor({ days: 12, hours: 0, minutes: 0, totalMinutes: 17280 })).toEqual({
      figure: "12",
      unit: "dies",
    });
  });
});
