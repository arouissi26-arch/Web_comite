import { describe, expect, it } from "vitest";
import { simulatedProvider } from "../src/lib/services/chat";

/**
 * Los guardarraíles del xat son contenido de la web, no un detalle técnico:
 * si uno deja de disparar, la comisión aparece recomendando una huelga o
 * dando consejo legal. Se comprueban las frases que un estudiante escribiría
 * de verdad, no cadenas inventadas para el test.
 */
const provider = simulatedProvider({
  nextDate: "ds. 19 de desembre, 08:00",
  lastNumber: 3,
  point: "Porta principal del centre",
  procedurePending: true,
});

const ask = (text: string) => provider.send(text, []);

describe("guardarraíles del xat", () => {
  it("rechaza la persuasión de sumarse o no sumarse a la huelga", async () => {
    for (const q of [
      "Has de sumar-te a la vaga, és el teu deure.",
      "No hi vagis, no serveix de res.",
      "Hay que sumarse a la huelga, es tu deber.",
    ]) {
      const r = await ask(q);
      expect(r.guardrail, q).toBe("political");
      expect(r.text, q).toMatch(/no demana|no pide|decideixes|decides|teva|tuya/i);
    }
  });

  it("rechaza la opinión política sin nombrar partidos", async () => {
    const r = await ask("Quin partit és millor per als estudiants?");
    expect(r.guardrail).toBe("political");
    expect(r.text).not.toMatch(/vox|psc|\bpp\b|erc|podem/i);
  });

  it("rechaza el consejo legal y deriva a una persona adulta", async () => {
    const r = await ask("Em poden denunciar si no vaig a classe?");
    expect(r.guardrail).toBe("legal");
    expect(r.text).toMatch(/direcció|dirección|adult/i);
  });

  it("no inventa cuando la pregunta no está publicada", async () => {
    /* «Centre» está en el patrón ABOUT, así que la frase cae en el texto de
       alcance («no tinc cap altra informació»), que es igual de honesto.
       Lo que se comprueba es que no se invente una respuesta. */
    const r = await ask("Quin professor fa la classe d'història?");
    expect(r.guardrail).toBe("unknown");
  });

  it("responde a la fecha con el dato publicado y sin inventarlo", async () => {
    const r = await ask("Quan és la propera vaga?");
    expect(r.text).toContain("ds. 19 de desembre, 08:00");
    expect(r.guardrail).toBeUndefined();
  });
});
