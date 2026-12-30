import { toSrgb, type Finish, type Light, type Shading, type Values, type Vec3 } from "@tonewright/scena";

/** A stage a model stands in, whatever its game: the light, how the picture is finished and what is behind it. */
export type Room = {
  /** What the picker shows. */
  readonly name: string;
  readonly light: Light;
  readonly finish: Finish;
  /** The wash behind the model in linear light, falling off to near-black at the edges; drawn by CSS, not the shader. */
  readonly backdrop: Vec3;
};

/** A stage lighting preset: a room, and what each of a game's looks takes for a whole frame in it, by the look's name. */
export type Lighting = Room & { readonly scene: Readonly<Record<string, Values>> };

/** A room with its settings bound to every shading that reads them. Build it once, before the first frame. */
export function bound(room: Room, shadings: readonly Shading[], rig: Values): Lighting {
  const lit = shadings.filter(look => Object.keys(look.scene).length > 0);
  return { ...room, scene: Object.fromEntries(lit.map(look => [look.name, look.lit(rig)])) };
}

/** The room a game's look is tuned in, under that look's own light. */
export const studio = (light: Light): Room => ({ name: "Studio", light, finish: { bloom: { threshold: 1.1, strength: 0.6, halo: 1 }, floor: 0 }, backdrop: [0.055, 0.06, 0.085] });

/** Low warm key, magenta wash, a wet floor. */
export const GALLERY: Room = {
  name: "Gallery",
  light: {
    key: { to: [0.55, 0.35, 0.5], colour: [1, 0.92, 0.84] },
    fill: { to: [-0.5, -0.15, 0.35], colour: [0.42, 0.36, 0.62] },
    back: { to: [-0.4, 0.3, -0.86], colour: [1, 0.74, 0.82] },
    sky: [0.3, 0.27, 0.4],
    ground: [0.2, 0.16, 0.19],
  },
  finish: { bloom: { threshold: 0.72, strength: 0.55, halo: 3.2 }, floor: 0.18 },
  backdrop: [0.045, 0.012, 0.028],
};

/** Cool and even, for looking at geometry rather than at a character. */
export const NEUTRAL: Room = {
  name: "Neutral",
  light: {
    key: { to: [0.5, 0.45, 0.74], colour: [0.98, 0.98, 1] },
    fill: { to: [-0.5, -0.25, 0.4], colour: [0.6, 0.64, 0.72] },
    back: { to: [-0.45, 0.35, -0.82], colour: [0.9, 0.93, 1] },
    sky: [0.36, 0.38, 0.42],
    ground: [0.2, 0.2, 0.2],
  },
  finish: { bloom: { threshold: 1.1, strength: 0.45, halo: 1 }, floor: 0 },
  backdrop: [0.07, 0.075, 0.09],
};

/** The backdrop as an sRGB CSS colour, for the stage element behind the canvas. */
export function backdropCss({ backdrop }: Pick<Room, "backdrop">): string {
  return `rgb(${backdrop.map((v) => Math.round(255 * toSrgb(v))).join(" ")})`;
}
