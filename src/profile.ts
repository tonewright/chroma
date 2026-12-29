import { shading, type Shading, type Values, type Vec3 } from "@tonewright/scena";
import { GALLERY, NEUTRAL, studio, type Lighting } from "./lighting.js";
import * as look from "./wuwa.js";

/** Only draw properties used to select the material belong here. */
export type Part = {
  readonly kind: "Body" | "Face" | "Eye" | "Hair" | null;
  readonly family?: number;
  readonly sheet?: number;
  readonly mapped?: boolean;
  readonly sphere?: readonly [number, number, number, number];
  readonly regions?: {
    readonly decode: { channel: number; scale: number; mask: number; shift: number };
    readonly second: number;
    readonly skin: Vec3 | null;
    readonly specular: readonly number[] | null;
  };
  readonly response?: SkinResponse;
};

/** Per-draw inputs, in linear light. Supply only for a verified classic body material. */
export type SkinResponse = {
  readonly scattering: Vec3;
  readonly skinScattering: Vec3;
  readonly least: number;
  readonly source: "mask" | number;
};

export type Sheets = { readonly bump?: string; readonly light?: string; readonly areas?: string };

export type Wearing = {
  readonly look: Shading;
  readonly textures: Readonly<Record<string, string | undefined>>;
  readonly values: Values;
};

function response(input: SkinResponse): Values {
  const valid = (colour: Vec3) => colour.length === 3 && colour.every(v => Number.isFinite(v) && v >= 0);
  const fraction = (v: number) => Number.isFinite(v) && v >= 0 && v <= 1;
  if (!valid(input.scattering) || !valid(input.skinScattering) || !fraction(input.least) ||
      !(input.source === "mask" || fraction(input.source))) {
    throw new RangeError("Invalid skin response.");
  }
  return {
    scattering: input.scattering, skin_scattering: input.skinScattering,
    skin_control: [1, input.least, input.source === "mask" ? -1 : input.source],
  };
}

const [body, body3, face, hair] = [shading(look.body), shading(look.body3), shading(look.face), shading(look.hair)];
const shadings: readonly Shading[] = [body, body3, face, hair];

type Rig = Parameters<typeof body.lit>[0];

const sceneOf = (rig: Rig): Readonly<Record<string, Values>> => Object.fromEntries(shadings.map((one) => [one.name, one.lit(rig)]));

const GALLERY_RIG: Rig = {
  shadow: [0.82, 0.8, 0.94], shadow_warm: [0.98, 0.8, 0.82], bounce_warm: [0.86, 0.66, 0.7], rim_colour: [1, 0.82, 0.86], rim_strength: 0.2, back_strength: 1.35,
  round: 0.75, terminator: 0.12, softness: 0.42, deep: -0.35, deep_softness: 0.55, deep_depth: 0.1,
};

const NEUTRAL_RIG: Rig = {
  shadow: [0.78, 0.8, 0.88], shadow_warm: [0.9, 0.78, 0.76], bounce_warm: [0.7, 0.66, 0.66], rim_colour: [0.92, 0.94, 1], rim_strength: 0.1, back_strength: 0.8,
  round: 0.75, terminator: 0.2, softness: 0.25, deep: -0.3, deep_softness: 0.4, deep_depth: 0.18,
};

const LIGHT_3 = 1;
const HAIR = 2;

const ROUND: ReadonlySet<Part["kind"]> = new Set<Part["kind"]>(["Face", "Eye"]);

/** Choose a shading and its bindings from the supplied part and map roles. */
export function wornBy(group: Part, sheets: Sheets, room?: string): Wearing {
  // Hair's light slot is a highlight strip whose blue does not say its family: read from blue, hair came out matte.
  const family = group.kind === "Hair" ? HAIR : (group.family ?? 0);
  const since3 = family === LIGHT_3 || group.mapped === true;
  if (group.response && (group.kind !== "Body" || family !== 0 || since3)) {
    throw new Error("A skin response requires a classic body.");
  }
  const textures = { normal: sheets.bump, light: sheets.light, room };
  const values = { sheet: sheets.bump ? (group.sheet ?? 0) : 0, since3: since3 ? 1 : 0, family };
  if (group.kind && ROUND.has(group.kind)) {
    const [x, y, z] = group.sphere ?? [0, 0, 0];
    return { look: face, textures, values: { ...values, ball: [x, y, z, group.sphere ? 1 : 0] } };
  }
  if (group.kind === "Hair" || (group.kind === null && family === HAIR)) return { look: hair, textures, values };
  if (!since3) {
    if (group.response) {
      if (group.response.source === "mask" && !sheets.light) throw new Error("Missing skin mask.");
      return { look: body, textures, values: { ...values, ...response(group.response) } };
    }
    return { look: body, textures, values };
  }
  const { regions } = group;
  if (!regions) return { look: body3, textures, values };
  const { decode, second, skin, specular } = regions;
  return {
    look: body3,
    textures: { ...textures, areas: sheets.areas },
    values: { ...values, ...decode, second, skin: skin ?? [0, 0, 0], specular: specular ?? [], tables: [skin ? 1 : 0, specular ? 1 : 0] },
  };
}

/** Shared character materials and lighting for Wuthering Waves. */
export const WUWA: {
  readonly body: Shading;
  readonly shadings: readonly Shading[];
  readonly wornBy: typeof wornBy;
  readonly taper: typeof look.TAPER;
  readonly lighting: readonly [Lighting, Lighting, Lighting];
} = {
  body,
  shadings,
  wornBy,
  taper: look.TAPER,
  lighting: [
    { ...GALLERY, scene: sceneOf(GALLERY_RIG) },
    { ...studio(look.STUDIO), scene: sceneOf(look.RIG) },
    { ...NEUTRAL, scene: sceneOf(NEUTRAL_RIG) },
  ],
};
