import assert from "node:assert/strict";
import { test } from "node:test";
import { ChromaError, wornBy } from "../dist/index.js";

const decode = { channel: 0, scale: 255.5, mask: 15, shift: -1 };
function bind(changes) {
  const regions = { decode, second: -1, skin: null, specular: null, ...changes };
  return wornBy({ kind: "Body", family: 1, regions }, { areas: "ids" }).values;
}

function rejected(code, changes) {
  assert.throws(() => bind(changes), error => error instanceof ChromaError && error.code === code);
}

test("region decoding limits texture selectors, byte masks and integer shifts", () => {
  for (const patch of [
    { channel: -1 }, { scale: "255" }, { channel: 4 }, { channel: 1.5 }, { scale: -1 }, { scale: Infinity },
    { scale: 2 ** 31 - 1 }, { mask: -1 }, { mask: 256 }, { mask: 1.2 }, { shift: -2 }, { shift: 32 }, { shift: NaN },
  ]) rejected("INVALID_REGION_DECODE", { decode: { ...decode, ...patch } });
  for (const second of [-2, 4, Infinity, 0.1]) rejected("INVALID_REGION_DECODE", { second });
  const result = bind({ decode: { channel: 3, scale: 0, mask: 255, shift: 31, sheet: 99 }, second: 3 });
  assert.equal(result.sheet, 0);
  assert.equal(result.scale, 0);
  assert.equal(result.shift, 31);
  assert.equal(bind({}).shift, -1);
});

test("mapped skin uses ordered limits and a finite weight", () => {
  for (const skin of [[2, 1, 0], [1, Infinity, 0], [0, 1, -0.1], [0, 1, 1.1], [0, 0], [NaN, 1, 1], [1, 1, "0"]]) {
    rejected("INVALID_REGION_SKIN", { skin });
  }
  assert.deepEqual(bind({ skin: [0, 0, 0] }).skin, [0, 0, 0]);
});

test("a missing specular table differs from an explicitly dark region", () => {
  assert.deepEqual(bind({}).tables, [0, 0]);
  assert.deepEqual(bind({ specular: [] }).tables, [0, 1]);
  assert.deepEqual(bind({ specular: [0.2, 0] }).specular, [0.2, 0, 0, 0, 0]);
  assert.deepEqual(bind({ specular: [1, 2, 3, 4, 5] }).specular, [1, 2, 3, 4, 5]);
  for (const specular of [[1, 2, 3, 4, 5, 6], [NaN], [-1], [1e99], Array(2)]) {
    rejected("INVALID_REGION_SPECULAR", { specular });
  }
});
