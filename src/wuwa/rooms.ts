import type { Shading } from "@tonewright/scena";
import { GALLERY, NEUTRAL, studio, type Lighting, type Room } from "../lighting.js";
import type { body } from "./materials.js";

type Rig = Parameters<typeof body.lit>[0];

// Keep the character lights separate from the Gallery used by other profiles.
const CHARACTER_GALLERY = {
  ...GALLERY,
  light: {
    key: { to: [0.4, 0.86, 0.51], colour: [1.22, 1.04, 0.99] },
    fill: { to: [-0.55, -0.25, 0.25], colour: [0.38, 0.43, 0.85] },
    back: { to: [0.3, -0.67, -0.75], colour: [0.41, 0.7, 1.5] },
    sky: [0.29, 0.34, 0.49],
    ground: [0.12, 0.08, 0.19],
  },
  finish: { bloom: { threshold: 0.98, strength: 0.39 }, floor: 0 },
} as const;

/** The studio the look is tuned in, its beams in the eye's space. */
const STUDIO = {
  key: { to: [0.6, 0.5, 0.62], colour: [1, 0.96, 0.9] },
  fill: { to: [-0.5, -0.2, 0.3], colour: [0.52, 0.6, 0.78] },
  back: { to: [-0.45, 0.35, -0.82], colour: [1, 0.83, 0.66] },
  sky: [0.3, 0.33, 0.4],
  ground: [0.17, 0.15, 0.14],
} as const;

const STUDIO_RIG: Rig = {
  rim_width: 5, contact_reach: 18, contact_strength: 0.72, diffuse_occlusion: 0.72,
  shadow: [0.7, 0.76, 0.96], shadow_warm: [1, 0.62, 0.58], bounce_warm: [0.78, 0.52, 0.48],
  rim_colour: [1, 1.05, 1.25], rim_strength: 0.14, back_strength: 1.1,
  round: 0.75, terminator: 0.25, softness: 0.055, deep: -0.25, deep_softness: 0.3, deep_depth: 0.3,
};

const GALLERY_RIG: Rig = {
  rim_width: 7, contact_reach: 22, contact_strength: 0.8, diffuse_occlusion: 0.8,
  shadow: [0.82, 0.8, 0.94], shadow_warm: [0.98, 0.8, 0.82], bounce_warm: [0.86, 0.66, 0.7],
  rim_colour: [0.78, 1.18, 1.42], rim_strength: 0.2, back_strength: 1.35,
  round: 0.75, terminator: 0.12, softness: 0.42, deep: -0.35, deep_softness: 0.55, deep_depth: 0.1,
};

const NEUTRAL_RIG: Rig = {
  rim_width: 3, contact_reach: 12, contact_strength: 0.52, diffuse_occlusion: 0.52,
  shadow: [0.78, 0.8, 0.88], shadow_warm: [0.9, 0.78, 0.76], bounce_warm: [0.7, 0.66, 0.66],
  rim_colour: [0.92, 0.94, 1], rim_strength: 0.1, back_strength: 0.8,
  round: 0.75, terminator: 0.2, softness: 0.25, deep: -0.3, deep_softness: 0.4, deep_depth: 0.18,
};

/** Bind each room to every registered shading once, before the first frame. */
export function rooms(shadings: readonly Shading[]): readonly [Lighting, Lighting, Lighting] {
  function bind(room: Room, rig: Rig): Lighting {
    const { finish } = room;
    const scene = Object.fromEntries(shadings.map(look => [look.name, look.lit(rig)]));
    const bloom = finish.bloom && { ...finish.bloom, halo: 0 };
    return { ...room, scene, finish: { ...finish, bloom } };
  }
  return [bind(CHARACTER_GALLERY, GALLERY_RIG), bind(studio(STUDIO), STUDIO_RIG), bind(NEUTRAL, NEUTRAL_RIG)];
}
