import { ChromaError } from "../error.js";
import { details } from "./details.js";
import type { Shading, Values, Vec3 } from "@tonewright/scena";
import type { Lighting } from "../lighting.js";
import { ballValue, fringeHead, headValues, type HeadAxes } from "../head.js";
import { isColour } from "../numbers.js";
import { emissive, spillValues, type Spill } from "./costume.js";
import type { Profile, Wearing } from "../profile.js";
import { regionValues, type Regions } from "./regions.js";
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
  /** Decode a linear region map for a mapped body. Omit until the layout is known. */
  readonly regions?: Regions;
  /** Classic body only. Sheer requires base alpha to encode opacity. */
  readonly fabric?: "satin" | "sheer";
  /** Optional local return from a nearby emitter on a classic body draw. */
  readonly spill?: Spill;
  /** Hair only. Linear RGB fraction of the key that shaded hair returns, default [0.7, 0.7, 0.75]. */
  readonly hairScattering?: Vec3;
  readonly response?: SkinResponse;
};

/** Per-draw inputs, in linear light. Supply only for a verified classic body material. */
export type SkinResponse = {
  readonly scattering: Vec3;
  /** Also colours what shaded skin returns of the key. */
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
  /**
   * Eye only. The base colour again, when it holds two irises, one a side. It and the green of eyeDetail are read at
   * the second UV set, which must lay each eye on its own half. All else stays on the first.
   */
  readonly irises?: string;
};

const fraction = (v: number) => Number.isFinite(v) && v >= 0 && v <= 1;

function response(input: SkinResponse): Values {
  if (!isColour(input.scattering) || !isColour(input.skinScattering)) throw new ChromaError("INVALID_SCATTERING");
  if (!fraction(input.least) || !(input.source === "mask" || fraction(input.source))) throw new ChromaError("INVALID_SKIN_WEIGHT");
  return {
    scattering: input.scattering, skin_scattering: input.skinScattering,
    skin_control: [1, input.least, input.source === "mask" ? -1 : input.source],
  };
}

const shadings: readonly Shading[] = [body, body3, face, eye, hair, emissive];

const LIGHT_3 = 1;
const HAIR = 2;

/** Choose a shading and its bindings. Throws ChromaError for incompatible parts, invalid material data or invalid head axes. */
export function wornBy(group: Part, sheets: Sheets, room?: string): Wearing {
  const front = fringeHead(group);
  // Hair reads its highlight map whatever family it states.
  const family = group.kind === "Hair" ? HAIR : (group.family ?? 0);
  const isHair = group.kind === "Hair" || (group.kind === null && family === HAIR);
  const tint = group.hairScattering;
  if (tint !== undefined) {
    if (!isHair) throw new ChromaError("INCOMPATIBLE_HAIR");
    if (tint?.length !== 3 || !Array.from(tint).every(fraction)) {
      throw new ChromaError("INVALID_HAIR_SCATTERING");
    }
  }
  const since3 = family === LIGHT_3 || group.mapped === true;
  if ((group.response || group.fabric || group.spill) &&
      (group.kind !== "Body" || family !== 0 || since3)) {
    throw new ChromaError("INCOMPATIBLE_PART");
  }
  const textures = { normal: sheets.bump, light: sheets.light, room };
  const values = { sheet: sheets.bump ? (group.sheet ?? 0) : 0, since3: since3 ? 1 : 0, family };
  if (group.kind === "Face" || group.kind === "Eye") {
    const ball = ballValue(group.sphere);
    if (group.kind === "Eye" && (sheets.eyeDetail || sheets.irises)) {
      return {
        look: eye, ...(sheets.eyeDetail && { screen: "detail" as const }),
        textures: { ...textures, eye_detail: sheets.eyeDetail, irises: sheets.irises }, values: { ...values, ball },
      };
    }
    if (group.kind === "Face" && group.head && sheets.faceDistance) {
      return {
        look: face, textures: { ...textures, face_distance: sheets.faceDistance },
        values: { ...values, ball, ...headValues(group.head), contour: sheets.faceContour === "blue" ? 1 : 0 },
      };
    }
    return { look: face, textures, values: { ...values, ball, iris: group.kind === "Eye" ? 1 : 0 } };
  }
  if (isHair) {
    const strand = { ...values, hair_scattering: tint ?? [0.7, 0.7, 0.75] };
    if (!front) return { look: hair, textures, values: strand };
    return {
      look: hair, screen: "foreground", textures,
      values: { ...strand, head_forward: headValues(front).head_forward },
    };
  }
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
  return {
    look: body3,
    textures: { ...textures, areas: sheets.areas },
    values: { ...values, ...regionValues(regions) },
  };
}

/** Shared character materials and lighting for Wuthering Waves. */
export const WUWA: Profile<Part, Sheets> & {
  /** Optional masked fabric, pigmented hair and resting marks. */
  readonly details: typeof details;
  readonly body: Shading;
  /** A self-lit draw with linear HDR colour and optional sRGB base.
   * Set values.core to additional linear RGB light on bright, pale texels. Defaults to black. */
  readonly emissive: typeof emissive;
  readonly wornBy: typeof wornBy;
  /** Width in CSS pixels before vertex taper. The host supplies the base line colour in linear RGB. */
  readonly outline: { readonly taper: typeof TAPER; readonly inside: "soft"; readonly perspective: true; readonly width: number };
  readonly taper: typeof TAPER;
  /** Picker order, default first. Daylight, Indoor, Neutral. */
  readonly lighting: readonly [Lighting, Lighting, Lighting];
  /** Named references to the two scene presets in lighting. */
  readonly environments: { readonly daylight: Lighting; readonly indoor: Lighting };
} = {
  details,
  body,
  emissive,
  shadings,
  wornBy,
  outline: { taper: TAPER, inside: "soft", perspective: true, width: 0.55 },
  taper: TAPER,
  ...rooms(shadings),
};
