import assert from "node:assert/strict";
import { test } from "node:test";
import { ChromaError, classicBody, GALLERY, wornBy, WUWA } from "../dist/index.js";

const surface = {
  hasTangents: true, diffuse: "fabric",
  normal: { id: "n", blue: 45, alpha: 211 },
  light: { id: "l", blue: 0 },
};

test("a classic fit and a part with known roles produce the same Scena material", () => {
  const part = wornBy({ kind: "Body", family: 0, sheet: 0 }, { bump: "n", light: "l" });
  assert.equal(part.look, WUWA.body);
  const expected = part.look.material({ base: "fabric", textures: part.textures, values: part.values });
  assert.deepEqual(classicBody(surface), expected);
  assert.deepEqual(expected.values, { family: 0, since3: 0, sheet: 0 });
  for (const patch of [
    { hasTangents: false }, { diffuse: undefined }, { normal: undefined }, { light: undefined },
    { normal: { ...surface.normal, alpha: null } }, { normal: { ...surface.normal, blue: null } },
    { normal: { ...surface.normal, alpha: -1 } }, { normal: { ...surface.normal, blue: 256 } },
    { normal: { ...surface.normal, alpha: 0.5 } }, { normal: { ...surface.normal, blue: NaN } },
    { light: { ...surface.light, blue: 126 } }, { light: { ...surface.light, blue: null } },
  ]) assert.equal(classicBody({ ...surface, ...patch }), undefined);
});

test("mapped materials, round faces and hair keep distinct bindings", () => {
  const regions = { decode: { channel: 2, scale: 255, mask: 7, shift: 3 }, second: 1,
    skin: [1, 2, 0.1], specular: [0.2, 0.4] };
  const mapped = wornBy({ kind: "Body", mapped: true, regions }, { areas: "ids" });
  assert.equal(mapped.textures.areas, "ids");
  assert.deepEqual(mapped.values.tables, [1, 1]);
  assert.equal(mapped.values.since3, 1);
  assert.equal(wornBy({ kind: "Hair", family: 0 }, {}).values.family, 2);
  assert.deepEqual(wornBy({ kind: "Eye", sphere: [1, 2, 3, 4] }, {}).values.ball, [1, 2, 3, 1]);
  for (const preset of WUWA.lighting) {
    for (const look of WUWA.shadings) {
      assert.deepEqual(Object.keys(preset.scene[look.name] ?? {}).sort(), Object.keys(look.scene).sort());
    }
  }
});

test("per-draw scattering accepts explicit zero, refuses incomplete or incompatible evidence", () => {
  const response = { source: 0, least: 0.2, scattering: [1, 0, 0], skinScattering: [0, 1, 0] };
  const part = { kind: "Body", response };
  assert.deepEqual(wornBy(part, {}).values.skin_control, [1, 0.2, 0]);
  const mask = { ...part, response: { ...response, source: "mask" } };
  assert.deepEqual(wornBy(mask, { light: "l" }).values.skin_control, [1, 0.2, -1]);
  assert.throws(() => wornBy(mask, {}), /mask/);
  for (const invalid of [{ least: NaN }, { source: -1 }, { skinScattering: [0, 0, Infinity] }]) {
    assert.throws(() => wornBy({ ...part, response: { ...response, ...invalid } }, {}), RangeError);
  }
  assert.throws(() => wornBy({ ...part, mapped: true }, {}), /classic/);
  assert.throws(() => wornBy({ ...part, kind: "Face" }, {}), /classic/);
});

test("the picker opens in Daylight and reuses the named environments", () => {
  assert.deepEqual(WUWA.lighting.map(room => room.name), ["Daylight", "Indoor", "Neutral"]);
  assert.equal(WUWA.lighting[0], WUWA.environments.daylight);
  assert.equal(WUWA.lighting[1], WUWA.environments.indoor);
});

test("character lighting keeps bloom inside the silhouette and a fine tapered stroke", () => {
  for (const room of WUWA.lighting) assert.equal(room.finish.bloom?.halo ?? 0, 0);
  assert.ok(GALLERY.finish.bloom.halo > 0);
  assert.equal(WUWA.outline.width, 0.55);
  assert.equal(WUWA.outline.taper, WUWA.taper);
  assert.equal(WUWA.outline.inside, "soft");
});

test("Neutral keeps inspection lighting while Daylight and Indoor use directional bounce", () => {
  const [daylight, indoor, neutral] = WUWA.lighting;
  assert.equal(neutral.finish.tone, undefined);
  assert.equal(neutral.finish.smoothEdges, undefined);
  assert.equal(neutral.finish.bloom.knee, undefined);
  for (const values of Object.values(neutral.scene)) assert.equal(values.environment, 0);

  // Daylight shows lit colours about as painted, so nothing may grade them.
  assert.deepEqual(daylight.finish, { tone: false, smoothEdges: true, exposure: 0, bloom: undefined });
  assert.ok(indoor.finish.bloom.knee > 0 && indoor.finish.bloom.knee <= indoor.finish.bloom.threshold);
  for (const [i, room] of WUWA.lighting.entries()) for (const values of Object.values(room.scene)) assert.equal(values.clamped, i === 0 ? 1 : 0);
  assert.equal(indoor.finish.tone, "filmic");
  assert.notDeepEqual(daylight.light.key.to, indoor.light.key.to);
  for (const room of [daylight, indoor]) {
    assert.equal(room.finish.smoothEdges, true);
    for (const values of Object.values(room.scene)) assert.ok(values.environment > 0);
  }
});

test("every room gives the rim a near-white light, and Daylight stands before a near-neutral backdrop", () => {
  const spread = colour => Math.max(...colour) / Math.min(...colour);
  for (const room of WUWA.lighting) for (const { rim_colour } of Object.values(room.scene)) assert.ok(spread(rim_colour) < 1.2);
  assert.ok(spread(WUWA.environments.daylight.backdrop) < 1.2);
});

test("only a face with head axes and a distance map opts into painted shadows", () => {
  const head = { forward: [0, -2, 0], right: [3, 0, 0] };
  const maps = { faceDistance: "distance" };
  const face = wornBy({ kind: "Face", head }, maps);
  assert.equal(face.textures.face_distance, "distance");
  assert.deepEqual(face.values.head_forward, [0, -1, 0]);
  assert.deepEqual(face.values.head_right, [1, 0, 0]);
  for (const kind of ["Eye", "Hair", "Body", null]) {
    assert.deepEqual(wornBy({ kind, head }, maps), wornBy({ kind }, {}));
  }
  assert.deepEqual(wornBy({ kind: "Face", head }, {}), wornBy({ kind: "Face" }, maps));
  for (const right of [[0, 0, 0], [0, 1, 0], [1, 1, 0], [NaN, 0, 1]]) {
    assert.throws(() => wornBy({ kind: "Face", head: { ...head, right } }, maps), /head axes/);
  }
});

test("iris detail only selects the eye shading on an explicitly identified eye", () => {
  const sheets = { eyeDetail: "iris" };
  const eye = wornBy({ kind: "Eye" }, sheets);
  assert.equal(eye.look.name, "wuwa.eye");
  assert.equal(eye.screen, "detail");
  assert.equal(wornBy({ kind: "Eye" }, {}).screen, undefined);
  assert.equal(eye.textures.eye_detail, "iris");
  assert.equal(wornBy({ kind: "Eye" }, {}).look.name, "wuwa.face");
  for (const kind of ["Face", "Hair", "Body", null]) {
    assert.deepEqual(wornBy({ kind }, sheets), wornBy({ kind }, {}));
  }
});

test("a sheet of two irises selects the eye shading, with or without iris detail", () => {
  const both = wornBy({ kind: "Eye" }, { eyeDetail: "iris", irises: "colour" });
  assert.equal(both.look.name, "wuwa.eye");
  assert.equal(both.screen, "detail");
  assert.deepEqual([both.textures.eye_detail, both.textures.irises], ["iris", "colour"]);
  assert.equal(wornBy({ kind: "Eye" }, { eyeDetail: "iris" }).textures.irises, undefined);
  const plain = wornBy({ kind: "Eye" }, { irises: "colour" });
  assert.equal(plain.look.name, "wuwa.eye");
  assert.equal(plain.screen, undefined);
  for (const kind of ["Face", "Hair", "Body", null]) {
    assert.deepEqual(wornBy({ kind }, { irises: "colour" }), wornBy({ kind }, {}));
  }
});

test("hair scattering follows the selected shading and preserves explicit black", () => {
  const part = { kind: "Hair" };
  const hairScattering = [0, 0, 0];
  const head = { forward: [0, -1, 0], right: [-1, 0, 0] };
  assert.deepEqual(wornBy(part, {}).values.hair_scattering, [0.7, 0.7, 0.75]);
  for (const draw of [part, { ...part, head, fringe: true }, { kind: null, family: 2 }]) {
    const bound = wornBy({ ...draw, hairScattering }, { light: "strip" });
    assert.deepEqual(bound.values.hair_scattering, hairScattering);
  }
  const outOfRange = { 0: 1, 1: 1, 2: 2, length: 3 };
  for (const colour of [[1, 1], [1, 1, NaN], [1, -1, 1], [2, 0, 0], outOfRange, null]) {
    assert.throws(() => wornBy({ ...part, hairScattering: colour }, {}), { code: "INVALID_HAIR_SCATTERING" });
  }
  for (const kind of ["Body", "Eye", "Face", null]) {
    assert.throws(() => wornBy({ kind, hairScattering }, {}), { code: "INCOMPATIBLE_HAIR" });
  }
});

test("front hair requires a verified role and posed axes", () => {
  const head = { forward: [0, -2, 0], right: [3, 0, 0] };
  const hair = wornBy({ kind: "Hair", head, fringe: true }, {});
  assert.equal(hair.screen, "foreground");
  assert.deepEqual(hair.values.head_forward, [0, -1, 0]);
  assert.equal(wornBy({ kind: "Hair", head }, {}).screen, undefined);
  assert.throws(() => wornBy({ kind: "Hair", fringe: true }, {}), /posed head axes/);
  assert.throws(() => wornBy({ kind: "Body", head, fringe: true }, {}), /Hair draw/);
  assert.equal(WUWA.outline.perspective, true);
});

test("a second shadow threshold requires explicit face bindings", () => {
  const part = { kind: "Face", head: { forward: [0, -1, 0], right: [1, 0, 0] } };
  const maps = { faceDistance: "angles", faceContour: "blue" };
  assert.equal(wornBy(part, maps).values.contour, 1);
  assert.equal(wornBy(part, { faceDistance: "angles" }).values.contour, 0);
  assert.equal(wornBy(part, { faceContour: "blue" }).values.contour, undefined);
  assert.equal(wornBy({ kind: "Eye" }, maps).values.contour, undefined);
});

test("fabric and local spill require classic body draws and preserve explicit zero", () => {
  const part = { kind: "Body", fabric: "sheer" };
  const spill = { centre: [1, 2, 3], radius: 0.1, colour: [0, 0, 0] };
  const result = wornBy({ ...part, spill }, {});
  assert.equal(result.coverage, "blend");
  assert.deepEqual(result.values.source_ball, [1, 2, 3, 0.1]);
  assert.deepEqual(result.values.spill, [0, 0, 0]);
  assert.equal(wornBy({ ...part, fabric: "satin" }, {}).coverage, undefined);
  for (const patch of [{ kind: "Hair" }, { mapped: true }, { family: 1 }]) {
    assert.throws(() => wornBy({ ...part, ...patch }, {}), /classic/);
  }
  for (const patch of [{ radius: 0 }, { radius: Infinity }, { centre: [1, 2] }, { colour: [-1, 0, 0] }]) {
    assert.throws(() => wornBy({ ...part, spill: { ...spill, ...patch } }, {}), RangeError);
  }
});

test("invalid inputs carry a stable code and serialize without material data", () => {
  assert.throws(() => wornBy({ kind: "Eye", sphere: [0, NaN, 0, 1] }, { eyeDetail: "private" }), error => {
    assert.ok(error instanceof ChromaError && error instanceof RangeError);
    assert.deepEqual(JSON.parse(JSON.stringify(error)), {
      level: "error", source: "chroma", code: "INVALID_CENTRE", message: "Supply a finite face centre.",
    });
    return true;
  });
  assert.throws(() => wornBy({ kind: "Hair", fringe: true }, {}), { code: "INVALID_FRINGE" });
});
