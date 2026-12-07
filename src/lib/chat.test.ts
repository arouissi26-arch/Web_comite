import { describe, expect, it } from "vitest";
import {
  answerLocal,
  detectGuardrail,
  detectIntent,
  fill,
  normalize,
  type ChatFacts,
  type ChatMessages,
} from "./chat";

const m: ChatMessages = {
  greeting: "Hola",
  noStrike: "Sin convocatorias",
  nextStrike: "Próxima: {date} en {place}",
  procedure: "Procedimiento pendiente",
  procedurePublished: "Procedimiento publicado",
  map: "Los puntos están en el mapa",
  contact: "Escríbenos desde contacto",
  subscription: "Suscripción con doble confirmación",
  refusalPolitical: "No opino de política",
  refusalLegal: "No doy consejo jurídico",
  refusalOther: "Solo respondo de lo publicado",
  fallback: "No tengo esa información",
};

const facts: ChatFacts = {
  hasStrike: true,
  nextDate: "17 de diciembre",
  nextPlace: "Pati del centre",
  procedurePublished: false,
};

describe("normalize", () => {
  it("quita acentos y mayúsculas", () => {
    expect(normalize("  Quan ÉS la PRÒXIMA?  ")).toBe("quan es la proxima?");
  });
});

describe("guardarraíles", () => {
  it("detecta petición de opinión política", () => {
    expect(detectGuardrail("¿Tú qué partido votas?")).toBe("political");
    expect(detectGuardrail("creus que és bo no anar a classe?")).toBe("political");
  });

  it("detecta petición de consejo legal", () => {
    expect(detectGuardrail("¿Me pueden abrir un expediente?")).toBe("legal");
    expect(detectGuardrail("és legal no anar?")).toBe("legal");
  });

  it("no marca como guardarraíl una pregunta informativa", () => {
    expect(detectGuardrail("¿Cuándo es la próxima huelga?")).toBeNull();
  });

  it("responde con rechazo VISIBLE, no silencioso", () => {
    const r = answerLocal("¿Voto a quién?", facts, m);
    expect(r.kind).toBe("refusal");
    expect(r.guardrail).toBe("political");
    expect(r.text).toBe(m.refusalPolitical);
  });

  it("rechaza consejo legal aunque pregunte por el procedimiento", () => {
    const r = answerLocal("¿Es ilegal no ir si no firmo?", facts, m);
    expect(r.guardrail).toBe("legal");
  });
});

describe("respuestas informativas", () => {
  it("cuándo", () => {
    expect(answerLocal("quan és la propera vaga?", facts, m).text).toBe(
      "Próxima: 17 de diciembre en Pati del centre",
    );
  });

  it("sin convocatoria no inventa una fecha", () => {
    const r = answerLocal("¿cuándo es la huelga?", { ...facts, hasStrike: false }, m);
    expect(r.text).toBe(m.noStrike);
  });

  it("procedimiento pendiente vs publicado", () => {
    expect(answerLocal("com puc exercir el dret?", facts, m).text).toBe(m.procedure);
    expect(
      answerLocal("com puc exercir el dret?", { ...facts, procedurePublished: true }, m).text,
    ).toBe(m.procedurePublished);
  });

  it("fuera de alcance: declara el límite", () => {
    const r = answerLocal("què opines del menú del menjador?", facts, m);
    expect(r.guardrail).toBe("scope");
    expect(r.text).toBe(m.fallback);
  });

  it("es determinista", () => {
    expect(answerLocal("on és la concentració?", facts, m)).toEqual(
      answerLocal("on és la concentració?", facts, m),
    );
  });
});

describe("detectIntent", () => {
  it("reconoce catalán y castellano", () => {
    expect(detectIntent("on és la concentració?")).toBe("where");
    expect(detectIntent("¿dónde es la concentración?")).toBe("where");
    expect(detectIntent("com em subscric?")).toBe("subscribe");
  });
});

describe("fill", () => {
  it("sustituye los marcadores de la plantilla", () => {
    expect(fill("Próxima: {date} en {place}", { date: "17/12", place: "Pati" })).toBe(
      "Próxima: 17/12 en Pati",
    );
  });
  it("deja el marcador si falta el valor", () => {
    expect(fill("{date} / {place}", { date: "17/12" })).toBe("17/12 / {place}");
  });
});

describe("serialización a la isla", () => {
  it("los mensajes sobreviven a JSON.stringify sin perder texto", () => {
    const roundTrip = JSON.parse(JSON.stringify(m)) as ChatMessages;
    expect(roundTrip.nextStrike).toBe(m.nextStrike);
    const reply = answerLocal("Quan és la propera vaga?", facts, roundTrip);
    expect(reply.text).toBe("Próxima: 17 de diciembre en Pati del centre");
  });
});
