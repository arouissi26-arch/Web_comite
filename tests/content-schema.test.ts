import assert from "node:assert/strict";
import test from "node:test";
import {
  comunicatSchema,
  membreSchema,
  puntSchema,
  vagaSchema,
} from "../src/content/schemas";

const exampleVaga = {
  status: "example",
  source: "generated",
  slug: "fixture-no-publicar",
  idioma: "ca",
  titol: "[EXEMPLE] Dada de prova, no és una convocatòria",
  estat: "convocada",
  motius: [],
  puntsRefs: [],
  urgent: false,
};

test("accepta una entrada de vaga d’exemple sense dates ni ubicacions inventades", () => {
  const result = vagaSchema.parse(exampleVaga);
  assert.equal(result.status, "example");
  assert.equal(result.timeZone, "Europe/Madrid");
  assert.deepEqual(result.puntsRefs, []);
});

test("rebutja una zona horària diferent de Europe/Madrid", () => {
  assert.equal(
    vagaSchema.safeParse({ ...exampleVaga, timeZone: "UTC" }).success,
    false,
  );
});

test("un comunicat d’exemple valida la numeració i és publicat per defecte", () => {
  const result = comunicatSchema.parse({
    status: "example",
    source: "generated",
    numero: "00/0000",
    slug: "fixture-comunicat-no-publicar",
    idioma: "ca",
    titol: "[EXEMPLE] Comunicat de prova",
    dataPublicacio: new Date(0),
    darreraActualitzacio: new Date(0),
    resum: "[EXEMPLE] Text de prova no publicable.",
  });
  assert.equal(result.estat, "publicat");
  assert.equal(result.numero, "00/0000");
});

test("un comunicat cancel·lat necessita nota visible", () => {
  assert.equal(
    comunicatSchema.safeParse({
      status: "example",
      source: "generated",
      numero: "00/0000",
      slug: "fixture-nota-no-publicar",
      idioma: "ca",
      titol: "[EXEMPLE] Nota de prova",
      dataPublicacio: new Date(0),
      darreraActualitzacio: new Date(0),
      resum: "Resum de prova.",
      estat: "cancel·lat",
    }).success,
    false,
  );
});

test("una membre queda no autoritzada per defecte", () => {
  const result = membreSchema.parse({
    status: "pending",
    source: "generated",
    nomPublic: "Persona de prova",
  });
  assert.equal(result.autoritzat, false);
});

test("no publica una vaga sense data, verificació i font oficial", () => {
  assert.equal(
    vagaSchema.safeParse({ ...exampleVaga, status: "published" }).success,
    false,
  );
});

test("no publica un punt sense adreça i coordenades verificades", () => {
  assert.equal(
    puntSchema.safeParse({
      status: "published",
      source: "client",
      nom: "[EXEMPLE] Punt de prova no publicable",
    }).success,
    false,
  );
});

test("un punt publicat necessita font i data de verificació", () => {
  const publishedPoint = {
    status: "published",
    source: "client",
    idioma: "en",
    nom: "Verified meeting point",
    adreca: "Verified address",
    lat: 41.38,
    lng: 2.17,
    fontUrl: "https://example.org/official-notice",
    verificatEl: "2026-12-01T10:00:00+01:00",
  };
  assert.equal(puntSchema.safeParse(publishedPoint).success, true);
  assert.equal(
    puntSchema.safeParse({ ...publishedPoint, fontUrl: undefined }).success,
    false,
  );
  assert.equal(
    puntSchema.safeParse({ ...publishedPoint, verificatEl: undefined }).success,
    false,
  );
});

test("una ubicació pot quedar pendent sense adreça ni coordenades", () => {
  const result = puntSchema.parse({
    status: "pending",
    source: "generated",
    nom: "[EXEMPLE] Punt pendent de dades",
  });
  assert.equal(result.lat, undefined);
  assert.equal(result.lng, undefined);
});
