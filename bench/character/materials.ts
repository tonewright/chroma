import { plain, type Material, type Texture, type Vec3 } from "@tonewright/scena";
import { WUWA, type Wearing } from "../../dist/index.js";
import type { Part } from "./geometry.js";

type Pixel = (u: number, v: number) => [number, number, number, number];

function sheet(side: number, pixel: Pixel, srgb = false): Texture {
  const data = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      data.set(pixel((x + 0.5) / side, (y + 0.5) / side), (y * side + x) * 4);
    }
  }
  return { format: "rgba8", width: side, height: side, srgb, data };
}

export function sheets() {
  const weave = (u: number, v: number) => Math.sin(400 * u) * Math.sin(500 * v);
  return {
    cloth: sheet(1024, (u, v) => [70, 99 + 24 * weave(u, v), 160, 255], true),
    silk: sheet(512, (u, v) => [180, 193, 252, 112 + 30 * weave(u, v)], true),
    bump: sheet(512, (u, v) => [128 + 9 * weave(u, v), 128, 0, 76]),
    metal: sheet(128, () => [128, 128, 255, 40]),
    skin: sheet(512, (_, v) => [255, 160 * (1 - v), 0, 255]),
    distance: sheet(512, (u, v) => [255 * u, 0, 128 + 85 * Math.sin(v * Math.PI), 255]),
    strand: sheet(1024, (u, v) => [128 + 88 * Math.cos(v * 16), 110 + 70 * Math.sin(300 * u), 0, 88]),
    iris: sheet(256, (u, v) => [220 * v, Math.min(255, 520 * Math.hypot(u - 0.5, v - 0.5)), 70, 255]),
  };
}

function binding({ look, values, textures, screen, coverage }: Wearing, colour: Vec3, base?: string) {
  return look.material({ values, textures, screen, coverage, colour, base });
}

export function materials(): Record<Part, Material> {
  const head = { forward: [0, 0, 1], right: [-1, 0, 0] } as const;
  const sphere = [0, 0.34, 0, 0.66] as const;
  const skin = [1, 0.68, 0.58] as const;
  const hair = [0.19, 0.32, 0.65] as const;
  const cloth = { kind: "Body", sheet: 3, fabric: "satin" } as const;
  return {
    skin: binding(WUWA.wornBy({ kind: "Body" }, { light: "skin" }), skin),
    face: binding(WUWA.wornBy({ kind: "Face", sphere, head }, { faceDistance: "distance", faceContour: "blue" }), skin),
    iris: binding(WUWA.wornBy({ kind: "Eye", sphere }, { eyeDetail: "iris" }), [0.21, 0.16, 0.45]),
    hair: binding(WUWA.wornBy({ kind: "Hair" }, { light: "strand" }), hair),
    fringe: binding(WUWA.wornBy({ kind: "Hair", head, fringe: true }, { light: "strand" }), hair),
    satin: binding(WUWA.wornBy({
      ...cloth, spill: { centre: [0, -0.87, 0.57], radius: 0.42, colour: [0.3, 0.6, 2] },
    }, { bump: "bump" }), [1, 1, 1], "cloth"),
    veil: binding(WUWA.wornBy({ ...cloth, fabric: "sheer" }, { bump: "bump" }), [1, 1, 1], "silk"),
    trim: binding(WUWA.wornBy(cloth, { bump: "metal" }), [0.86, 0.57, 0.2]),
    light: WUWA.emissive.material({ colour: [0.5, 1, 2], values: { core: [0.5, 1.5, 3] } }),
  };
}

export function basic({ colour, base, coverage, textures }: Material) {
  return plain.material({ colour, base, coverage, textures: { normal: textures?.normal } });
}
