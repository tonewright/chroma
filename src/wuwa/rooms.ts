import type { Shading } from "@tonewright/scena";
import { NEUTRAL, type Lighting, type Room } from "../lighting.js";
import type { body } from "./materials.js";

type Rig = Parameters<typeof body.lit>[0];

const SCENE_RIG = {
  environment: 1, rim_width: 7, contact_reach: 22, contact_strength: 0.8, diffuse_occlusion: 0.8,
  bounce_warm: [0.86, 0.66, 0.7], back_strength: 1.35,
  round: 0.75, terminator: 0.12, deep: -0.35, deep_softness: 0.55, deep_depth: 0.1,
} as const;

const NEUTRAL_RIG: Rig = {
  environment: 0, rim_width: 3, contact_reach: 12, contact_strength: 0.52, diffuse_occlusion: 0.52,
  shadow: [0.78, 0.8, 0.88], shadow_warm: [0.9, 0.78, 0.76], bounce_warm: [0.7, 0.66, 0.66],
  rim_colour: [0.92, 0.94, 1], rim_strength: 0.1, back_strength: 0.8,
  round: 0.75, terminator: 0.2, softness: 0.25, deep: -0.3, deep_softness: 0.4, deep_depth: 0.18,
};

const DAYLIGHT: Room = {
  name: "Daylight",
  light: {
    key: { to: [-0.56, 0.79, 0.39], colour: [1.38, 1.22, 1.18] },
    fill: { to: [0.7, 0.13, 0.45], colour: [0.54, 0.66, 1.02] },
    back: { to: [0.43, 0.48, -0.76], colour: [0.84, 1.12, 1.58] },
    sky: [0.35, 0.49, 0.74],
    ground: [0.25, 0.21, 0.2],
  },
  finish: {
    tone: "filmic", smoothEdges: true, exposure: 0.24, balance: [1, 1, 1.08],
    bloom: { threshold: 1.55, knee: 0.50, strength: 0.29 },
  },
  backdrop: [0.052, 0.089, 0.147],
};

const INDOOR: Room = {
  name: "Indoor",
  light: {
    key: { to: [0.78, 0.37, 0.5], colour: [1.19, 0.91, 0.71] },
    fill: { to: [-0.8, 0.23, 0.44], colour: [0.4, 0.55, 0.92] },
    back: { to: [-0.65, 0.4, -0.66], colour: [0.53, 0.75, 1.22] },
    sky: [0.24, 0.25, 0.37],
    ground: [0.2, 0.13, 0.12],
  },
  finish: {
    tone: "filmic", smoothEdges: true, exposure: -0.24, balance: [1.04, 1, 0.96],
    bloom: { threshold: 0.78, knee: 0.29, strength: 0.22 },
  },
  backdrop: [0.065, 0.03, 0.021],
};

/** Bind each room to shadings that read the rig, before the first frame. */
export function rooms(shadings: readonly Shading[]) {
  const lit = shadings.filter(look => Object.keys(look.scene).length > 0);
  function bind(room: Room, rig: Rig): Lighting {
    const { finish } = room;
    const scene = Object.fromEntries(lit.map(look => [look.name, look.lit(rig)]));
    const bloom = finish.bloom && { ...finish.bloom, halo: 0 };
    return { ...room, scene, finish: { ...finish, bloom } };
  }
  const daylight = bind(DAYLIGHT, {
    ...SCENE_RIG, shadow: [0.64, 0.77, 1], shadow_warm: [0.93, 0.82, 0.88],
    rim_colour: [0.84, 1.05, 1.32], rim_strength: 0.16, softness: 0.24,
  });
  const indoor = bind(INDOOR, {
    ...SCENE_RIG, shadow: [0.67, 0.68, 0.86], shadow_warm: [0.84, 0.71, 0.88],
    rim_colour: [0.72, 0.97, 1.46], rim_strength: 0.18, softness: 0.48,
  });
  return {
    lighting: [daylight, indoor, bind(NEUTRAL, NEUTRAL_RIG)],
    environments: { daylight, indoor },
  } as const;
}
