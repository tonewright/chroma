import { build } from "esbuild";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const { outputFiles } = await build({
  entryPoints: ["tests/render.ts"], bundle: true, write: false, format: "iife",
});
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.setContent('<canvas width="192" height="192" style="width:192px;height:192px"></canvas>');
  await page.addScriptTag({ content: outputFiles[0].text });
  const { count, colours, changed, glError, identical } = await page.evaluate(() => window.result);
  console.log({ count, colours, changed, glError });
  assert.deepEqual(errors, []);
  assert.equal(glError, 0);
  assert.ok(identical, "Fit and part selection must agree on every RGBA byte");
  assert.ok(count > 1000);
  assert.equal(new Set(colours).size, 3);
  assert.ok(changed > 0, "scattering inputs must affect the shadow boundary");
} finally {
  await browser.close();
}
