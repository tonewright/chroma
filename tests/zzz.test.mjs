import assert from "node:assert/strict";
import { test } from "node:test";
import { ZZZ } from "../dist/index.js";

const { wornBy } = ZZZ;

test("a ZZZ part picks its shading, screen role and only the maps it reads", () => {
  const sheets = { base: "base", bump: "n", light: "m", areas: "a", faceDistance: "angle", palette: "colours", matcaps: ["gold"] };
  const head = { forward: [0, -2, 0], right: [1, 0, 0] };
  const body = wornBy({ kind: "Body" }, sheets);
  assert.equal(body.look, ZZZ.body);
  assert.equal(body.textures.back, undefined);
  assert.equal(body.textures.cap0, "gold");
  assert.equal(wornBy({ kind: "Body", doubleSided: true }, sheets).textures.back, "base");
  const fringe = wornBy({ kind: "Hair", fringe: true, head }, sheets);
  assert.equal(fringe.screen, "foreground");
  assert.deepEqual(fringe.values.head_forward, [0, -1, 0]);
  assert.equal(wornBy({ kind: "Eye" }, sheets).screen, "detail");
  assert.equal(wornBy({ kind: "Face" }, sheets).textures.face_distance, undefined);
  assert.equal(wornBy({ kind: "Face", head }, sheets).textures.face_distance, "angle");
  const nose = { level: 0.9, below: 0.6 };
  assert.equal(wornBy({ kind: "Face", nose }, sheets).textures.ink, undefined);
  assert.equal(wornBy({ kind: "Face", nose, head }, sheets).textures.ink, "base");
  assert.deepEqual(ZZZ.lighting.map(room => room.name), ["Studio", "Street", "Neutral"]);
  for (const room of ZZZ.lighting) for (const look of ZZZ.shadings) {
    assert.deepEqual(Object.keys(room.scene[look.name]).sort(), Object.keys(look.scene).sort());
  }
});

test("slot tables fill to five and a matcap without its texture reflects nothing", () => {
  const { values } = wornBy({ kind: "Body", slots: {
    skin: null, shadow: [[0.1, 0.2, 0.3]], size: [15],
    matcaps: [{ sheet: 0, tint: [1, 0.5, 0] }, { sheet: 1 }, null],
  } }, { matcaps: ["gold"] });
  assert.equal(values.skin_slot, -1);
  assert.equal(wornBy({ kind: "Body" }, {}).values.skin_slot, -2);
  assert.equal(values.shadow.length, 15);
  assert.deepEqual(values.shadow.slice(0, 3), [0.1, 0.2, 0.3]);
  assert.deepEqual(values.spot, [15, 1, 1, 1, 1]);
  assert.deepEqual(values.cap_sheet, [0, -1, -1, -1, -1]);
});

test("a stated skin slot takes the warm defaults a table leaves out", () => {
  const { values } = wornBy({ kind: "Body", slots: { skin: 1, shadow: [[1, 0, 0]] } }, {});
  const at = (table, slot) => values[table].slice(slot * 3, slot * 3 + 3);
  assert.deepEqual(at("shadow", 0), [1, 0, 0]);
  assert.notDeepEqual(at("shadow", 1), at("shadow", 2));
  assert.notDeepEqual(at("shallow", 1), at("shallow", 0));
  assert.deepEqual(at("shallow", 0), at("shallow", 2));
  assert.deepEqual(wornBy({ kind: "Body", slots: { shadow: [[1, 0, 0]] } }, {}).values.known, [1, 0]);
});

test("ZZZ inputs out of range are refused by code", () => {
  const refused = (part, code, sheets = {}) => assert.throws(() => wornBy({ kind: "Body", ...part }, sheets), { code });
  for (const slots of [{ skin: 5 }, { skin: 0.5 }, { shadow: [[1, 1]] }, { softness: [NaN] }, { rim: [[-1, 0, 0]] },
    { range: Array(6).fill(1) }, { shine: Infinity }, { shadow: [[1, 1, 1], null] }]) refused({ slots }, "INVALID_SLOTS");
  for (const cap of [{ sheet: 5 }, { sheet: 0, strength: -1 }, { sheet: 0, refract: { repeat: [1, NaN], offset: [0, 0], depth: 1 } },
    { sheet: 0, blend: "multiply" }, { sheet: 0, refract: { repeat: [1], offset: [0, 0, 0], depth: 1 } }]) {
    refused({ slots: { matcaps: [cap] } }, "INVALID_MATCAP");
  }
  refused({}, "INVALID_MATCAP", { matcaps: Array(6).fill("cap") });
  refused({ fringe: true }, "INVALID_FRINGE");
  refused({ kind: "Face", nose: { level: NaN, below: 0 } }, "INVALID_NOSE");
  refused({ kind: "Face", sphere: [0, NaN, 0, 1] }, "INVALID_CENTRE");
});
