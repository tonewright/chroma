import { css, type Shading } from "@tonewright/scena";
import { NEUTRAL, type Lighting, type Room } from "../lighting.js";
import type { body } from "./body.js";

type Rig = Parameters<typeof body.lit>[0];

// What cloth and hair are tinted by in each band: deep, shade, turn, shallow, glow and front.
const WARM = [css("#edd9d7"), css("#d9c7c5"), css("#dfccca"), css("#f4f5e6"), css("#fff2ed"), css("#fffeed")].flat();

const MENU_RIG: Rig = {
  tints: WARM, ambient: 0.08, hair_lift: 0.07,
  // Fits the game's character grade to 0.03 from black to white.
  gain: 1.18, shoulder: 0.72,
  rim_strength: 0.55, rim_width: 2.5, fringe_reach: 11, contact_reach: 9,
};

/** The agent screen: a high key a little to the right, falling flat on the face. */
const MENU: Room = {
  name: "Studio",
  light: {
    key: { to: [0.245, 0.702, 0.669], colour: [0.9, 0.9, 0.9] },
    fill: { to: [-0.5, -0.2, 0.3], colour: [0.6, 0.66, 0.8] },
    back: { to: [-0.45, 0.35, -0.82], colour: [1, 0.95, 0.9] },
    sky: [0.9, 0.95, 1],
    ground: [0.75, 0.7, 0.7],
  },
  finish: { tone: false, smoothEdges: true, bloom: { threshold: 0.86, knee: 0.2, strength: 0.32, halo: 0 } },
  backdrop: [0.052, 0.055, 0.062],
};

/** Night on the street: a warm key from the side under a violet sky. */
const STREET: Room = {
  name: "Street",
  light: {
    ...MENU.light,
    key: { to: [0.62, 0.48, 0.62], colour: [1.02, 0.94, 0.86] },
    sky: [0.95, 0.8, 1.15], ground: [0.7, 0.55, 0.8],
  },
  finish: { ...MENU.finish, bloom: { threshold: 0.8, knee: 0.2, strength: 0.4, halo: 0 } },
  backdrop: [0.045, 0.012, 0.028],
};

const EVEN: Room = { ...NEUTRAL, light: { ...NEUTRAL.light, sky: [1, 1, 1], ground: [0.9, 0.9, 0.9] }, finish: { tone: false } };

/** Bind each room to the shadings before the first frame. */
export function rooms(shadings: readonly Shading[]): readonly [Lighting, Lighting, Lighting] {
  const bind = (room: Room, rig: Rig): Lighting =>
    ({ ...room, scene: Object.fromEntries(shadings.map(look => [look.name, look.lit(rig)])) });
  return [
    bind(MENU, MENU_RIG),
    bind(STREET, { ...MENU_RIG, ambient: 0.1, rim_strength: 0.8 }),
    bind(EVEN, { ...MENU_RIG, tints: Array(WARM.length).fill(1), ambient: 0.1, rim_strength: 0.2 }),
  ];
}
