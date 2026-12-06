import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEditorial } from "../scripts/editorial-rules.mjs";
const previous = { data:{ status:"published", dataPublicacio:"2026-01-01", darreraActualitzacio:"2026-01-01", canvis:[] }, content:"Original" };
test("published records cannot be deleted or silently changed", () => {
  assert.ok(checkEditorial(previous, undefined).length);
  assert.ok(checkEditorial(previous, {...previous, content:"Changed"}).length);
  assert.deepEqual(checkEditorial(previous, { data:{...previous.data, darreraActualitzacio:"2026-01-02", canvis:[{data:"2026-01-02",descripcio:"Correction"}]}, content:"Changed" }), []);
});
test("history is append only", () => {
  const recorded = { ...previous, data:{...previous.data, canvis:[{data:"2026-01-02",descripcio:"Correction"}]}};
  assert.ok(checkEditorial(recorded, previous).length);
});
