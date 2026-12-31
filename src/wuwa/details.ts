import { layer, layered, plain, shading, type Material, type Shading } from "@tonewright/scena";
import { ChromaError } from "../error.js";
import { body, hair } from "./materials.js";

/** Separate linear alpha texture and two unitless fractions in [0, 1]. */
export type FabricMask = {
  readonly texture: string;
  /** Coverage at normal incidence when the mask is white. */
  readonly density: number;
  /** Strength of the increase in optical depth at grazing angles. */
  readonly edge: number;
};

const weave = layer({
  name: "weave",
  textures: ["veil"],
  values: { density: "float", edge: "float" },
  surface: `
    void surface(inout Surface s, Light l) {
      float density = texture(veil, s.uv).a * material.density;
      // Geometry determines optical depth. A normal map only changes the light.
      vec3 face = dot(s.facing, s.facing) > 1e-12 ? normalize(s.facing) : s.normal;
      float cosine = clamp(abs(dot(face, s.toward)), 0.001, 1.0);
      float depth = mix(1.0, 1.0 / cosine, material.edge);
      s.opacity *= 1.0 - pow(1.0 - density, depth);
    }`,
});

const maskedBody: Shading = layered(body, weave);
const maskedPlain: Shading = layered(plain, weave);

// Light crosses the pigment twice on its way to and from the highlight.
const pigmentedHair: Shading = layered(hair, layer({
  name: "pigment",
  surface: `
    void surface(inout Surface s, Light l) {
      float transmission = max(s.colour.r, max(s.colour.g, s.colour.b));
      float reflected = transmission * transmission;
      facts.zone *= reflected;
      facts.painted *= reflected;
    }`,
}));

const mark = shading({
  name: "resonance",
  shade: `
    vec3 shade(Surface s, Light l) {
      return vec3(0.008) * (l.sky + l.key_colour * max(dot(s.normal, l.key), 0.0));
    }`,
});

function masked(look: Shading, surface: Omit<Material, "shading">, mask: FabricMask): Material {
  if (typeof mask?.texture !== "string" || !mask.texture.trim()) throw new ChromaError("MISSING_FABRIC_MASK");
  const { density, edge } = mask;
  if (![density, edge].every(n => Number.isFinite(n) && n >= 0 && n <= 1)) {
    throw new ChromaError("INVALID_FABRIC_MASK");
  }
  return look.material(surface, { weave: { textures: { veil: mask.texture }, values: { density, edge } } });
}

/** Optional draws. Register these shadings alongside the profile when using the corresponding materials. */
export const details = {
  shadings: [mark, maskedBody, maskedPlain, pigmentedHair] as readonly Shading[],
  /** Resting ink. Only the alpha channel of the effect atlas controls coverage. */
  mark,
  /** Attenuate mapped highlights for pigmented hair without sky scattering. */
  pigmentedHair,
  /** Apply a separate coverage texture to a classic body with its original lighting bindings. */
  maskedBody: (surface: Omit<Material, "shading">, mask: FabricMask) => masked(maskedBody, surface, mask),
  /** Inspect the same mask with plain lighting. */
  maskedPlain: (surface: Omit<Material, "shading">, mask: FabricMask) => masked(maskedPlain, surface, mask),
} as const;
