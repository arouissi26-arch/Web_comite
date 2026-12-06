import { test } from "node:test";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
test("json and smtp dry runs use only reserved test addresses and never send", () => {
  for (const mode of ["json", "smtp"]) {
    const out = execFileSync(process.execPath, ["scripts/email-dryrun.mjs"], {encoding:"utf8", env:{...process.env,EMAIL_TRANSPORT:mode}});
    assert.match(out, /simulación sin envío/);
    assert.match(out, /recipient@example\.invalid/);
    assert.match(out, /\[EJEMPLO\]/);
  }
});
