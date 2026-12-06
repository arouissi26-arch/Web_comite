import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const originalPurpose = "Exercir d'enllaç informatiu per garantir que tots els estudiants disposin d'informació clara, veraç, i actualitzada sobre les convocatòries de vaga estudiantil que es puguin produir durant el curs, així com dels procediments i requisits establerts pel centre per exercir aquest dret correctament.";
const originalProcess = "Quan organitzacions com el Sindicat d'estudiants convoquen una vaga, ens encarreguem d'informar i comunicar a tots el alumnes sobre la vaga i els objectius i causes que té.";
const html = (locale) => readFileSync(`dist/${locale}/index.html`, "utf8").replaceAll("&#39;", "'").replaceAll("&amp;", "&");
test("original Catalan texts are literal and identified as such", () => {
  const page = html("ca");
  const paragraphs = [...page.matchAll(/<p\s+[^>]*data-source="verbatim"[^>]*>([^<]*)<\/p>/g)].map((match) => match[1]);
  assert.deepEqual(paragraphs, [originalPurpose, originalProcess]);
});
test("translations are marked pending and language navigation works", () => {
  for (const locale of ["es", "en"]) {
    const page = html(locale);
    assert.match(page, /data-pending="true"/);
    for (const link of ["ca", "es", "en"]) assert.match(page, new RegExp(`href="/${link}/" hreflang="${link}"`));
  }
});
test("public pages exclude full surnames and class names", () => {
  for (const locale of ["ca", "es", "en"]) {
    const page = html(locale);
    assert.doesNotMatch(page, /\bB1\b|\bS4\b/);
    const names = [...page.matchAll(/<span data-pending="true"[^>]*>([^<]*)<\/span>/g)].map((match) => match[1]).sort();
    assert.deepEqual(names, ["Daniel M.", "Martina B.", "Mae M.", "Aissa R.", "Micaela N.", "Gabriel M."].sort());
  }
});
