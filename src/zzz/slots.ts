import { css, type Values, type Vec3 } from "@tonewright/scena";
import { ChromaError } from "../error.js";
import { amount, finite, isColour } from "../numbers.js";

/** Material slots a light map's red selects. */
export const SLOTS = 5;

/** A reflection painted on a sphere and seen by the surface's direction to the camera. */
export type Matcap = {
  /** Index into `sheets.matcaps`. */
  readonly sheet: number;
  /** Linear RGB. Defaults to white. */
  readonly tint?: Vec3;
  /** Multiplies the reflected colour. Defaults to one. */
  readonly strength?: number;
  /** Multiplies the mask before it is clamped to one. Defaults to one. */
  readonly cover?: number;
  /** How the reflection joins the base colour. Defaults to "add". */
  readonly blend?: "replace" | "add" | "overlay";
  /** Shift by the base UVs for a gem or glass. Repeats, offsets and depth, in the game's units. */
  readonly refract?: { readonly repeat: readonly [number, number]; readonly offset: readonly [number, number]; readonly depth: number };
};

/**
 * What a material says of its five slots, all colours in linear light. The game keeps these beside the textures, so a
 * texture set alone does not hold them. Omit what is unknown. A missing entry takes the default for its slot.
 */
export type Slots = {
  /** The slot that is skin, 0 to 4, or null for none. Omit to estimate skin from the base colour. A face's is always the first. */
  readonly skin?: number | null;
  /** Multiplies the base colour in deep shade. Defaults to a cool grey, or a warm tone on skin. */
  readonly shadow?: readonly Vec3[];
  /** Multiplies the base colour between shade and light. Defaults to a lighter pair of the same. */
  readonly shallow?: readonly Vec3[];
  /** Width of the steps between bands in N dot L, up to 0.3. Defaults to 0.05. */
  readonly softness?: readonly number[];
  /** Colour of the highlight. Defaults to white. */
  readonly specular?: readonly Vec3[];
  /** How far a highlight spreads. Defaults to one. */
  readonly range?: readonly number[];
  /** Size of a stepped highlight: the game's toon specular times its model size, in hundredths. Defaults to one. */
  readonly size?: readonly number[];
  /** Zero keeps a stepped highlight. A positive value shapes it by the light map's blue, with this soft edge. */
  readonly shaped?: readonly number[];
  /** Colour of the light round the silhouette. Defaults to a dim white. */
  readonly rim?: readonly Vec3[];
  /** Colour of the outline and the nose line, over the darkened base. Defaults to a warm grey. */
  readonly line?: readonly Vec3[];
  /** Light given off by the material map's blue, from 0.2 where matcaps share that mask. Defaults to none. */
  readonly emission?: readonly Vec3[];
  /** One per slot. A material that numbers all five slots' textures 100 gives each slot its own, else 100 means none. */
  readonly matcaps?: readonly (Matcap | null)[];
  /** Multiplies the light map's green. Defaults to one. */
  readonly metallic?: number;
  /** Multiplies the material map's green. Defaults to one. */
  readonly smoothness?: number;
  /** Strength of every highlight. Defaults to 0.1. */
  readonly shine?: number;
  /** Whether the material map's blue masks the matcaps. Defaults to true. */
  readonly masked?: boolean;
};

const fitsSlots = (given: readonly unknown[]) => Array.isArray(given) && given.length <= SLOTS;

function each<T>(given: readonly T[] | undefined, fallback: (slot: number) => T, valid: (one: T) => boolean): T[] {
  if (given && !(fitsSlots(given) && given.every(valid))) throw new ChromaError("INVALID_SLOTS");
  return Array.from({ length: SLOTS }, (_, i) => given?.[i] ?? fallback(i));
}

const colours = (given: readonly Vec3[] | undefined, fallback: Vec3) => each(given, () => fallback, isColour).flat();
const numbers = (given: readonly number[] | undefined, fallback: number) => each(given, () => fallback, amount);
const scalar = (given: number | undefined, fallback: number) => {
  if (given !== undefined && !amount(given)) throw new ChromaError("INVALID_SLOTS");
  return given ?? fallback;
};

const WHITE: Vec3 = [1, 1, 1];
const NONE: Vec3 = [0, 0, 0];
// Chosen by eye for a material whose own numbers are unknown.
export const UNKNOWN = {
  shadow: css("#a7a2b6"), shallow: css("#d3cfda"), skinShadow: css("#ecd3d1"), skinShallow: css("#fcefeb"),
  line: css("#7d6d74"), rim: [0.3, 0.3, 0.32] as Vec3,
} as const;

const BLENDS = { replace: 0, add: 1, overlay: 2 } as const;
const NO_MATCAP = -1;
const NO_SKIN = -1;
const ESTIMATED = -2;

const pair = (v: readonly number[]) => v?.length === 2 && v.every(finite);

function validMatcap({ sheet, tint = WHITE, strength = 1, cover = 1, blend = "add", refract }: Matcap): boolean {
  return Number.isInteger(sheet) && sheet >= 0 && sheet < SLOTS && isColour(tint) && amount(strength) && amount(cover) &&
    Object.hasOwn(BLENDS, blend) && (!refract || (pair(refract.repeat) && pair(refract.offset) && finite(refract.depth)));
}

function matcapValues(given: readonly (Matcap | null)[] = [], sheets: number) {
  if (!fitsSlots(given) || !given.every(one => !one || validMatcap(one))) throw new ChromaError("INVALID_MATCAP");
  // A slot whose texture was not supplied reflects nothing.
  const slots = Array.from({ length: SLOTS }, (_, i) => (given[i] && given[i].sheet < sheets ? given[i] : null));
  return {
    cap_sheet: slots.map(one => one?.sheet ?? NO_MATCAP),
    cap_tint: slots.flatMap(one => [...(one?.tint ?? WHITE)]),
    cap_mix: slots.flatMap(one => [one?.strength ?? 1, one?.cover ?? 1, BLENDS[one?.blend ?? "add"], one?.refract?.depth ?? 0]),
    cap_refracts: slots.map(one => (one?.refract ? 1 : 0)),
    cap_shift: slots.flatMap(one => (one?.refract ? [...one.refract.repeat, ...one.refract.offset] : [0, 0, 0, 0])),
  };
}

/** The colours and steps of the bands, for every part. Skin is its slot, null for none, or undefined to estimate it. */
export function shadeValues({ shadow, shallow, softness }: Slots, skin: Slots["skin"]): Values {
  if (skin !== undefined && skin !== null && !(Number.isInteger(skin) && skin >= 0 && skin < SLOTS)) throw new ChromaError("INVALID_SLOTS");
  const stated = skin !== undefined;
  const shades = (given: readonly Vec3[] | undefined, other: Vec3, warm: Vec3) =>
    each(given, slot => (slot === skin ? warm : other), isColour).flat();
  return {
    // Estimated skin is a share of each texel, so only the shader can mix its warm pair in.
    known: [stated || shadow ? 1 : 0, stated || shallow ? 1 : 0],
    shadow: shades(shadow, UNKNOWN.shadow, UNKNOWN.skinShadow),
    shallow: shades(shallow, UNKNOWN.shallow, UNKNOWN.skinShallow),
    softness: numbers(softness, 0.05),
  };
}

/** The colour of each slot's line. */
export const lineValues = ({ line }: Slots): Values => ({ line: colours(line, UNKNOWN.line) });

/** What a body or hair reads beside its shade. */
export function shineValues(slots: Slots, sheets: number): Values {
  const { skin, emission, masked = true } = slots;
  const caps = matcapValues(slots.matcaps, sheets);
  return {
    skin_slot: skin === undefined ? ESTIMATED : (skin ?? NO_SKIN),
    specular: colours(slots.specular, WHITE),
    range: numbers(slots.range, 1),
    spot: numbers(slots.size, 1),
    shaped: numbers(slots.shaped, 0),
    rim: colours(slots.rim, UNKNOWN.rim),
    emission: colours(emission, NONE),
    gloss: [scalar(slots.metallic, 1), scalar(slots.smoothness, 1), scalar(slots.shine, 0.1)],
    masked: masked ? 1 : 0,
    // A glow and a matcap share one mask, each on its own side of 0.2.
    split: masked && emission && caps.cap_sheet.some(sheet => sheet !== NO_MATCAP) ? 1 : 0,
    ...caps,
  };
}
