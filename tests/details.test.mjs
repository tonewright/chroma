import assert from "node:assert/strict";
import { test } from "node:test";
import { ChromaError, WUWA } from "../dist/index.js";

const details = WUWA.details;
const mask = { texture: "opacity", density: 0, edge: 1 };

test("fabric masks keep the colour, lighting, cutout and explicit zeros", () => {
  const source = Object.freeze({ base: "colour", textures: { light: "light" }, coverage: "cutout", cutoff: 0.3 });
  for (const apply of [details.maskedBody, details.maskedPlain]) {
    const material = apply(source, mask);
    assert.equal(material.base, source.base);
    assert.equal(material.coverage, source.coverage);
    assert.equal(material.cutoff, source.cutoff);
    assert.deepEqual(material.textures, { light: "light", weave_veil: "opacity" });
    assert.deepEqual(material.values, { weave_density: 0, weave_edge: 1 });
    assert.ok(details.shadings.some(look => look.name === material.shading));
  }
});

test("a missing mask and unusable fractions have distinct failures", () => {
  for (const apply of [details.maskedBody, details.maskedPlain]) {
    assert.throws(() => apply({}, { ...mask, texture: " " }), { code: "MISSING_FABRIC_MASK" });
    for (const field of ["density", "edge"]) {
      for (const bad of [NaN, Infinity, -0.01, 1.01, null, "0"]) {
        assert.throws(() => apply({}, { ...mask, [field]: bad }), error =>
          error instanceof ChromaError && error.code === "INVALID_FABRIC_MASK" &&
          error.message === "Fabric density and edge must be in [0, 1].");
      }
    }
  }
});
