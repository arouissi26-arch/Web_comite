import assert from "node:assert/strict";
import test from "node:test";
import { getCopy } from "../src/i18n";
import { localizedPath, routeForPathname } from "../src/i18n/routes";

test("els diccionaris són complets i mantenen el nom propi", () => {
  assert.equal(
    getCopy("ca")["brand.title"],
    "Comissió de Comunicació de Vagues",
  );
  assert.equal(
    getCopy("es")["brand.title"],
    "Comissió de Comunicació de Vagues",
  );
  assert.equal(getCopy("es")["nav.calendar"], "Calendario");
  assert.equal(getCopy("en")["nav.calendar"], "Calendar");
});

test("les rutes de calendari tenen alternança lingüística real", () => {
  assert.equal(localizedPath("calendar", "ca"), "/ca/calendari/");
  assert.equal(localizedPath("calendar", "es"), "/es/calendario/");
  assert.equal(routeForPathname("/es/calendario/"), "calendar");
  assert.equal(localizedPath("calendar", "en"), "/en/calendar/");
  assert.equal(routeForPathname("/en/calendar/"), "calendar");
  assert.equal(routeForPathname("/en/announcements/example/"), "communicates");
});
