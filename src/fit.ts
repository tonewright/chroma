import { wornBy } from "./profile.js";
import type { Material } from "@tonewright/scena";

/** Constant channel bytes from the decoded top mip. Null denotes a varying channel. */
export type SurfaceMaps = {
  readonly hasTangents: boolean;
  readonly diffuse?: string;
  readonly normal?: { id: string; blue: number | null; alpha: number | null };
  readonly light?: { id: string; blue: number | null };
};

/** Conservative classic WuWa skin preview for a fit without target material metadata. */
export function classicBody(maps: SurfaceMaps): Material | undefined {
  const { diffuse, normal, light } = maps;
  if (!maps.hasTangents || !diffuse || !normal?.id || !light?.id ||
      light.blue !== 0 || normal.blue == null || normal.alpha == null) return;
  const { look, textures, values } = wornBy(
    { kind: "Body", family: 0, sheet: 0 },
    { bump: normal.id, light: light.id },
  );
  return look.material({ base: diffuse, textures, values });
}
