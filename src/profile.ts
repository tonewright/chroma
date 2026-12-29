import type { Material, Outline, Shading, Values } from "@tonewright/scena";
import type { Lighting } from "./lighting.js";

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

/**
 * What every game's profile offers. `Profile` alone fits any of them, for a host that only registers shadings, lists
 * lighting and draws outlines. State the part and sheets to bind materials.
 */
export type Profile<in Part = never, in Sheets = never> = {
  /** Register these with the viewer. A part's shading is always one of them. */
  readonly shadings: readonly Shading[];
  /** Choose a shading and its bindings for a part. Throws a ChromaError for inputs it cannot draw. */
  readonly wornBy: (part: Part, sheets: Sheets) => Wearing;
  /** The game's line. The host supplies its linear RGB colour. */
  readonly outline: Omit<Outline, "colour">;
  /** Picker order, default first. */
  readonly lighting: readonly [Lighting, ...Lighting[]];
};
