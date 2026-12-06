import assert from "node:assert/strict";
import test from "node:test";
import { deriveHeroState } from "../src/lib/hero-state";

const sample = {
  estat: "convocada" as const,
  dataInici: new Date(10_000),
  dataFi: new Date(20_000),
  urgent: false,
  published: true,
  verified: true,
};

test("sense convocatòria publicada manté l'estat tranquil", () => {
  assert.equal(deriveHeroState(new Date(5_000)), "sense_vaga");
});

test("no utilitza una vaga pendent o no verificada", () => {
  assert.equal(
    deriveHeroState(new Date(5_000), { ...sample, verified: false }),
    "sense_vaga",
  );
  assert.equal(
    deriveHeroState(new Date(5_000), { ...sample, published: false }),
    "sense_vaga",
  );
});

test("canvia de pròxima a avui i finalitzada segons les dates verificades", () => {
  assert.equal(deriveHeroState(new Date(5_000), sample), "vaga_proxima");
  assert.equal(deriveHeroState(new Date(15_000), sample), "vaga_avui");
  assert.equal(deriveHeroState(new Date(25_000), sample), "vaga_finalitzada");
});

test("una convocatòria urgent activa l'estat urgent", () => {
  assert.equal(
    deriveHeroState(new Date(5_000), { ...sample, urgent: true }),
    "urgent",
  );
});
