import type { Material, Shading, Values } from "@tonewright/scena";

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
