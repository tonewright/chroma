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
  const result = await page.evaluate(() => window.result);
  console.log(result);
  assert.deepEqual(errors, []);
  assert.equal(result.glError, 0);
  assert.ok(result.count > 1000, "The preview must cover part of the panel");
  assert.equal(new Set(result.colours).size, 3);
  assert.equal(result.fitDifferences, 0, "Fit and part selection must agree on every RGBA byte");
  assert.ok(result.scattering > 0, "Scattering must change the transition");
  assert.ok(result.greenOnSkin > 0, "The ramp weight must affect skin");
  assert.equal(result.greenOnCloth, 0, "Skin ramp weight must leave cloth alone");
  assert.equal(result.override, 0, "A constant zero skin fraction must override the mask");
  assert.ok(result.normalDetail > 0, "Highlights must respond to the normal map");
  assert.equal(result.unlitDifferences, 0, "Texture inspection must ignore the mask");
} finally {
  await browser.close();
}
