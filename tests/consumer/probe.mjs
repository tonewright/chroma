import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { WUWA } from "@tonewright/chroma";
import { plain } from "@tonewright/scena";

const chroma = createRequire(import.meta.resolve("@tonewright/chroma"));
assert.equal(chroma.resolve("@tonewright/scena"), fileURLToPath(import.meta.resolve("@tonewright/scena")));
const { look, ...bindings } = WUWA.wornBy({ kind: "Eye" }, { eyeDetail: "iris" });
assert.equal(look.material({ base: "eye", ...bindings }).screen, "detail");
const tint = [0, 0.5, 1];
const { look: hair, ...locks } = WUWA.wornBy({ kind: "Hair", hairScattering: tint }, { light: "strip" });
assert.deepEqual(locks.values.hair_scattering, tint);
assert.ok(hair.material({ base: "colour", ...locks }));
assert.ok(plain.material());
const masked = WUWA.details.maskedPlain({ base: "fabric" }, { texture: "veil", density: 0.7, edge: 0.5 });
assert.equal(masked.textures.weave_veil, "veil");
