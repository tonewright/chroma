import assert from "node:assert/strict";
import { test } from "node:test";
import { diagnostic } from "../tools/diagnostics.mjs";

test("launch errors identify the missing runtime without exposing paths", () => {
  const report = (message, gpu = false) => diagnostic("CHECK", new Error("browserType.launch: " + message), gpu);
  const missing = report("Executable doesn't exist at /private/bin");
  assert.equal(missing.code, "BROWSER_MISSING");
  assert.match(missing.message, /install chromium-headless-shell/);
  assert.match(report("Executable doesn't exist", true).message, /install chromium\.$/);
  const library = report("Target closed\n[err] error while loading shared libraries: libnspr4.so");
  assert.equal(library.code, "BROWSER_DEPENDENCIES_MISSING");
  assert.match(library.message, /install-deps/);
  assert.equal(report("Host system is missing dependencies to run browsers.").code, library.code);
  assert.equal(report("Target closed").code, "BROWSER_LAUNCH_FAILED");
  assert.doesNotMatch(JSON.stringify([missing, library]), /private|libnspr4|stack/);
});

test("comparison failures retain the check name and numeric difference on one line", () => {
  const failure = new assert.AssertionError({ message: "Room replay", expected: 0, actual: 2 });
  const record = diagnostic("CHECK", failure, false);
  assert.deepEqual(record, { code: "CHECK_FAILED", message: "Room replay (expected 0, got 2)" });
});
