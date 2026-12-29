import type { Shading } from "@tonewright/scena";
import { ChromaError } from "../error.js";
import { ballValue, fringeHead, headValues, type HeadAxes } from "../head.js";
import type { Lighting } from "../lighting.js";
import type { Wearing } from "../wearing.js";
import { body } from "./body.js";
import { eye, face } from "./face.js";
import { rooms } from "./rooms.js";
import { lineValues, shadeValues, shineValues, SLOTS, type Slots } from "./slots.js";

/** Only draw properties used to select the material belong here. */
export type ZzzPart = {
  /** Brows and lashes are eyes. */
  readonly kind: "Body" | "Face" | "Eye" | "Hair" | null;
  /** The material's own numbers. Without them the slots share neutral shades. */
  readonly slots?: Slots;
  /** The vertex colours and second UV set are the game's, which mark hair, slots, undersides and unmapped teeth. */
  readonly coded?: boolean;
  /** Read the second UV set on back faces. */
  readonly doubleSided?: boolean;
  /** Face centre and radius in mesh space. Only the centre sets the radial direction. */
  readonly sphere?: readonly [number, number, number, number];
  /** Posed axes for a mapped face or front hair. */
  readonly head?: HeadAxes;
  /** Identify the front hair draw for screen shadows and the brows seen through it. Requires head axes. */
  readonly fringe?: boolean;
  /** Base alpha masks a nose line. Requires head axes. The two cosines are how squarely a face must be seen, level and from below. */
  readonly nose?: { readonly level: number; readonly below: number };
};

/** IDs of textures the host has uploaded, indexed by purpose. All but the base, palette and matcaps are linear. */
export type ZzzSheets = {
  /** The base colour again, for a double-sided part's back or a nose line. */
  readonly base?: string;
  /** Red and green hold the tangent normal, blue a shift of the shadow edge. */
  readonly bump?: string;
  /** Red picks the slot, green marks metal and blue the highlight. */
  readonly light?: string;
  /** Red thins front hair, green is smoothness and blue masks matcaps and glow. */
  readonly areas?: string;
  /** Red holds the shadow angle, green its softness, blue a cheek light and alpha the map's share. */
  readonly faceDistance?: string;
  /** Sixteen by sixteen sRGB colours at half strength, picked by a coded eye's vertex red. */
  readonly palette?: string;
  /** Up to five sRGB spheres `Slots.matcaps` points into. Upload with `wrap: "repeat"` where one refracts. */
  readonly matcaps?: readonly string[];
};

const shadings: readonly Shading[] = [body, face, eye];

/** Choose a shading and its bindings. Throws a ChromaError for invalid slots, matcaps, axes, nose or fringe bindings. */
export function wornBy(part: ZzzPart, sheets: ZzzSheets): Wearing {
  const { kind, slots = {}, sphere, head, nose } = part;
  const front = fringeHead(part);
  const { matcaps = [] } = sheets;
  if (matcaps.length > SLOTS) throw new ChromaError("INVALID_MATCAP");
  const coded = part.coded ? 1 : 0;
  if (kind === "Face" || kind === "Eye") {
    // Both the distance map and the nose line are read by where the head points.
    const angles = { face_distance: head && sheets.faceDistance };
    const values = { coded, ball: ballValue(sphere), ...(head && headValues(head)) };
    if (kind === "Eye") {
      return { look: eye, screen: "detail", textures: { ...angles, palette: sheets.palette }, values: { ...shadeValues(slots, null), ...values } };
    }
    if (nose && ![nose.level, nose.below].every(Number.isFinite)) throw new ChromaError("INVALID_NOSE");
    return {
      look: face, textures: { ...angles, ink: nose && head && sheets.base },
      values: { ...shadeValues(slots, 0), ...lineValues(slots), ...values, nose: nose ? [nose.level, nose.below] : [0, 0] },
    };
  }
  const caps = Object.fromEntries(matcaps.map((id, i) => [`cap${i}`, id]));
  return {
    look: body,
    ...(front && { screen: "foreground" as const }),
    textures: { normal: sheets.bump, light: sheets.light, areas: sheets.areas, back: part.doubleSided ? sheets.base : undefined, ...caps },
    values: {
      ...shadeValues(slots, slots.skin), ...lineValues(slots), ...shineValues(slots, matcaps.length),
      coded, hair: kind === "Hair" ? 1 : 0, fringe: front ? 1 : 0, ...(front && headValues(front)),
    },
  };
}

/** Vertex red controls outline width in a coded mesh, but not on its eyes, which keep their palette entry there. */
const TAPER = 0;

/** Shared character materials and lighting for Zenless Zone Zero. */
export const ZZZ: {
  readonly body: Shading;
  readonly shadings: readonly Shading[];
  readonly wornBy: typeof wornBy;
  /** Width in CSS pixels before the taper, which only a coded mesh carries. Draw eyes without one. */
  readonly outline: { readonly taper: typeof TAPER; readonly inside: false; readonly perspective: true; readonly width: number };
  /** Picker order, default first. Studio, lit as the game's agent screen, then Street and Neutral. */
  readonly lighting: readonly [Lighting, Lighting, Lighting];
} = {
  body,
  shadings,
  wornBy,
  outline: { taper: TAPER, inside: false, perspective: true, width: 1.6 },
  lighting: rooms(shadings),
};
