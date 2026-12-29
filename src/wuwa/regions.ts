import type { Values, Vec3 } from "@tonewright/scena";
import { ChromaError } from "../error.js";

/** A mapped body's linear ID texture and optional region tables. */
export type Regions = {
  /** Multiply the selected RGBA channel (0 to 3) by scale, truncate and apply the byte mask.
   * Shift right by 0 to 31 bits for a second ID, or use -1 to disable it. */
  readonly decode: { readonly channel: number; readonly scale: number; readonly mask: number; readonly shift: number };
  /** Light map channel selecting the second ID at 0.5 or above. Use -1 to disable. */
  readonly second: number;
  /** Inclusive lower and upper skin limits, followed by the minimum skin fraction. */
  readonly skin: Vec3 | null;
  /** Up to five nonnegative highlight strengths. Missing entries are zero. Null keeps the material default. */
  readonly specular: readonly number[] | null;
};

export const SPECULAR_SLOTS = 5;
const SIGNED_INT_LIMIT = 2 ** 31;

function finite(value: number): boolean {
  return Number.isFinite(value) && Number.isFinite(Math.fround(value));
}

function integer(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

export function regionValues({ decode, second, skin, specular }: Regions): Values {
  if (!decode) throw new ChromaError("INVALID_REGION_DECODE");
  const { channel, scale, mask, shift } = decode;
  // A normalised texel can reach one. Check the scale after conversion to the GPU's float precision.
  if (!integer(channel, 0, 3) || !integer(second, -1, 3) || !integer(mask, 0, 255) ||
      !integer(shift, -1, 31) || !Number.isFinite(scale) || scale < 0 || Math.fround(scale) >= SIGNED_INT_LIMIT) {
    throw new ChromaError("INVALID_REGION_DECODE");
  }
  if (skin !== null) {
    if (!Array.isArray(skin) || skin.length !== 3) throw new ChromaError("INVALID_REGION_SKIN");
    const [low, high, least] = skin;
    if (!finite(low) || !finite(high) || low > high || !finite(least) || least < 0 || least > 1) {
      throw new ChromaError("INVALID_REGION_SKIN");
    }
  }
  const strengths = Array<number>(SPECULAR_SLOTS).fill(0);
  if (specular !== null) {
    if (!Array.isArray(specular) || specular.length > SPECULAR_SLOTS) throw new ChromaError("INVALID_REGION_SPECULAR");
    for (let i = 0; i < specular.length; i++) {
      const value = specular[i];
      if (!finite(value) || value < 0) throw new ChromaError("INVALID_REGION_SPECULAR");
      strengths[i] = value;
    }
  }
  return {
    channel, scale, mask, shift, second, skin: skin ?? [0, 0, 0], specular: strengths,
    tables: [skin === null ? 0 : 1, specular === null ? 0 : 1],
  };
}
