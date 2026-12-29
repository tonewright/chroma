import { ChromaError } from "../error.js";
import type { Material, Shading, Values, Vec3 } from "@tonewright/scena";
import type { Lighting } from "../lighting.js";
import { headValues, type HeadAxes } from "./face.js";
import { emissive, spillValues, type Spill } from "./costume.js";
import { rooms } from "./rooms.js";
import { body, body3, face, eye, hair, TAPER } from "./materials.js";

/** Only draw properties used to select the material belong here. */
export type Part = {
  readonly kind: "Body" | "Face" | "Eye" | "Hair" | null;
  /** Light-map family. Zero is classic, one is region-based and two is a hair strip. */
  readonly family?: number;
  /** Varying normal-map channels. Bit zero denotes blue and bit one denotes alpha. */
  readonly sheet?: number;
  /** The component uses a region map, even while the texture is unavailable. */
  readonly mapped?: boolean;
  /** Face centre and radius in mesh space. Only the centre sets the radial direction. */
  readonly sphere?: readonly [number, number, number, number];
  /** Identify the front hair draw for screen shadows and iris visibility. Requires head axes. */
  readonly fringe?: boolean;
  /** Posed axes for a mapped face or front hair. */
  readonly head?: HeadAxes;
  readonly regions?: {
    readonly decode: { channel: number; scale: number; mask: number; shift: number };
    readonly second: number;
    readonly skin: Vec3 | null;
    readonly specular: readonly number[] | null;
  };
  /** Classic body only. Sheer requires base alpha to encode opacity. */
  readonly fabric?: "satin" | "sheer";
  /** Optional local return from a nearby emitter on a classic body draw. */
  readonly spill?: Spill;
  readonly response?: SkinResponse;
};

/** Per-draw inputs, in linear light. Supply only for a verified classic body material. */
export type SkinResponse = {
  readonly scattering: Vec3;
  readonly skinScattering: Vec3;
  /** Blend the source fraction toward one by this amount in [0, 1]. */
  readonly least: number;
  /** Use mask red or a constant skin fraction in [0, 1]. */
  readonly source: "mask" | number;
};

/** IDs of textures the host has uploaded, indexed by purpose. */
export type Sheets = {
  readonly bump?: string;
  readonly light?: string;
  readonly areas?: string;
  /** Linear map. Red is the right-side shadow angle divided by pi, alpha weights the effect. */
  readonly faceDistance?: string;
  /** Blue in faceDistance holds a secondary angular threshold for small cast features. */
  readonly faceContour?: "blue";
  /** Linear iris map. Red gives sheen, green darkens the rim, blue places catchlights. */
  readonly eyeDetail?: string;
};

/** Supply these bindings and the base texture to the selected shading. */
export type Wearing = {
  /** Pass this role to the Scena material with the other bindings. */
  readonly screen?: Material["screen"];
  /** Pass to Scena when the material uses base alpha as opacity. */
  readonly coverage?: Material["coverage"];
  readonly look: Shading;
  readonly textures: Readonly<Record<string, string | undefined>>;
  readonly values: Values;
};

function response(input: SkinResponse): Values {
  const valid = (colour: Vec3) => colour.length === 3 && colour.every(v => Number.isFinite(v) && v >= 0);
  const fraction = (v: number) => Number.isFinite(v) && v >= 0 && v <= 1;
  if (!valid(input.scattering) || !valid(input.skinScattering)) throw new ChromaError("INVALID_SCATTERING");
  if (!fraction(input.least) || !(input.source === "mask" || fraction(input.source))) throw new ChromaError("INVALID_SKIN_WEIGHT");
  return {
    scattering: input.scattering, skin_scattering: input.skinScattering,
    skin_control: [1, input.least, input.source === "mask" ? -1 : input.source],
  };
}

const shadings: readonly Shading[] = [body, body3, face, eye, hair, emissive];

const LIGHT_3 = 1;
const HAIR = 2;

/** Choose a shading and its bindings. Throws a ChromaError for incompatible classic inputs, invalid light data, axes or fringe bindings. */
export function wornBy(group: Part, sheets: Sheets, room?: string): Wearing {
  if (group.fringe && (group.kind !== "Hair" || !group.head)) {
    throw new ChromaError("INVALID_FRINGE");
  }
  // Hair uses a highlight strip. Inferring its family from blue can remove all highlights.
  const family = group.kind === "Hair" ? HAIR : (group.family ?? 0);
  const since3 = family === LIGHT_3 || group.mapped === true;
  if ((group.response || group.fabric || group.spill) &&
      (group.kind !== "Body" || family !== 0 || since3)) {
    throw new ChromaError("INCOMPATIBLE_PART");
  }
  const textures = { normal: sheets.bump, light: sheets.light, room };
  const values = { sheet: sheets.bump ? (group.sheet ?? 0) : 0, since3: since3 ? 1 : 0, family };
  if (group.kind === "Face" || group.kind === "Eye") {
    const [x, y, z] = group.sphere ?? [0, 0, 0];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) throw new ChromaError("INVALID_CENTRE");
    const ball = [x, y, z, group.sphere ? 1 : 0] as const;
    if (group.kind === "Eye" && sheets.eyeDetail) {
      return { look: eye, screen: "detail", textures: { ...textures, eye_detail: sheets.eyeDetail }, values: { ...values, ball } };
    }
    if (group.kind === "Face" && group.head && sheets.faceDistance) {
      return {
        look: face, textures: { ...textures, face_distance: sheets.faceDistance },
        values: { ...values, ball, ...headValues(group.head), contour: sheets.faceContour === "blue" ? 1 : 0 },
      };
    }
    return { look: face, textures, values: { ...values, ball } };
  }
  if (group.fringe && group.head) {
    return { look: hair, screen: "foreground", textures, values: { ...values, head_forward: headValues(group.head).head_forward } };
  }
  if (group.kind === "Hair" || (group.kind === null && family === HAIR)) return { look: hair, textures, values };
  if (!since3) {
    if (group.response?.source === "mask" && !sheets.light) throw new ChromaError("MISSING_MASK");
    return {
      look: body, textures,
      ...(group.fabric === "sheer" ? { coverage: "blend" as const } : {}),
      values: {
        ...values,
        ...(group.response && response(group.response)),
        ...(group.fabric && { fabric: group.fabric === "sheer" ? 2 : 1 }),
        ...(group.spill && spillValues(group.spill)),
      },
    };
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
  /** A self-lit draw with linear HDR colour and optional sRGB base.
   * Set values.core to additional linear RGB light on bright, pale texels. Defaults to black. */
  readonly emissive: typeof emissive;
  readonly shadings: readonly Shading[];
  readonly wornBy: typeof wornBy;
  /** Width in CSS pixels before vertex taper. The host supplies the base line colour in linear RGB. */
  readonly outline: { readonly taper: typeof TAPER; readonly inside: "soft"; readonly perspective: true; readonly width: number };
  readonly taper: typeof TAPER;
  /** Gallery, Studio and Neutral in picker order. */
  readonly lighting: readonly [Lighting, Lighting, Lighting];
  /** Optional scenes with camera-relative beams and sky and ground aligned to world up. */
  readonly environments: { readonly daylight: Lighting; readonly indoor: Lighting };
} = {
  body,
  emissive,
  shadings,
  wornBy,
  outline: { taper: TAPER, inside: "soft", perspective: true, width: 0.55 },
  taper: TAPER,
  ...rooms(shadings),
};
