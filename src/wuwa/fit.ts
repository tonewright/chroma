import { wornBy } from "./profile.js";
import type { Material } from "@tonewright/scena";

/** Constant channel bytes from the decoded top mip. Null denotes a varying channel. */
export type SurfaceMaps = {
  readonly hasTangents: boolean;
  readonly diffuse?: string;
  readonly normal?: { id: string; blue: number | null; alpha: number | null };
  readonly light?: { id: string; blue: number | null };
};

/** Return a classic body material, or undefined if the mesh or maps are incompatible. */
export function classicBody(maps: SurfaceMaps): Material | undefined {
  const { diffuse, normal, light } = maps;
  if (!maps.hasTangents || !diffuse || !normal?.id || !light?.id ||
      light.blue !== 0 || !constantByte(normal.blue) || !constantByte(normal.alpha)) return;
  const { look, textures, values } = wornBy(
    { kind: "Body", family: 0, sheet: 0 },
    { bump: normal.id, light: light.id },
  );
  return look.material({ base: diffuse, textures, values });
}


function constantByte(value: number | null): boolean {
  return value !== null && Number.isInteger(value) && value >= 0 && value <= 255;
}
