import { test } from "node:test";
import assert from "node:assert/strict";
import { stateFor, selectStrike, type Strike } from "../src/lib/strike-state.ts";
const strike: Strike = { status: "published", source: "client", idioma: "ca", estat: "convocada", dataInici: "2027-03-15T09:00:00+01:00", dataFi: "2027-03-15T14:00:00+01:00", verificatEl: "2027-03-01", fontOficialUrl: "https://example.org/", urgent: false };
test("unpublished, unverified and cancelled items never appear as real", () => {
  for (const s of [{...strike,status:"example"}, {...strike,source:"generated"}, {...strike,verificatEl:undefined}, {...strike,fontOficialUrl:undefined}, {...strike,estat:"cancel·lada"}]) assert.equal(stateFor(s,new Date("2027-03-10T12:00:00Z")),"sense_vaga");
});
test("future, urgent, today and finished in Madrid", () => {
  assert.equal(stateFor(strike,new Date("2027-03-10T12:00:00Z")),"vaga_proxima");
  assert.equal(stateFor({...strike,urgent:true},new Date("2027-03-10T12:00:00Z")),"urgent");
  assert.equal(stateFor(strike,new Date("2027-03-14T23:15:00Z")),"vaga_avui");
  assert.equal(stateFor(strike,new Date("2027-03-15T13:01:00Z")),"vaga_finalitzada");
  assert.equal(stateFor({...strike,dataFi:"2027-03-17T14:00:00+01:00"},new Date("2027-03-16T10:00:00Z")),"vaga_avui");
  assert.equal(stateFor({...strike,dataFi:"invalid"},new Date("2027-03-10T12:00:00Z")),"sense_vaga");
});
test("prioritises next active strike over past and ignores other languages", () => {
  const now = new Date("2027-03-10T12:00:00Z");
  const past = {...strike, dataInici:"2027-03-01T09:00:00+01:00", dataFi:"2027-03-01T14:00:00+01:00"};
  assert.equal(selectStrike([past,strike],"ca",now),strike);
  assert.equal(selectStrike([strike],"en",now),undefined);
});
