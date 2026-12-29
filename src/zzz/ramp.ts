import { HEAD_WAY } from "../head.js";
import { SLOTS, UNKNOWN } from "./slots.js";

const glsl = (c: readonly number[]) => `vec3(${c.map(v => v.toFixed(5)).join(", ")})`;

/** Values and scene inputs every ZZZ shading declares. */
export const shared = {
  values: {
    known: "ivec2", shadow: `vec3[${SLOTS}]`, shallow: `vec3[${SLOTS}]`, softness: `float[${SLOTS}]`, coded: "int",
  },
  scene: {
    tints: "vec3[6]", ambient: "float", hair_lift: "float", gain: "float", shoulder: "float",
    rim_strength: "float", rim_width: "float", fringe_reach: "float", contact_reach: "float",
  },
  facts: { skin: "float", form_normal: "vec3" },
} as const;

/** Helpers for `surface`, which a shading's later functions can call too. */
export const PARTS = `${HEAD_WAY}float clamped(float v) { return clamp(v, 0.0, 1.0); }

// How far x has gone from one point to the next.
float past(float x, float from, float to) { return clamped((x - from) / (to - from)); }

// What a coded mesh's vertices say, as whole numbers.
int vertex_red(Surface s) { return int(s.vertex_colour.r * 255.0 + 0.5); }
int vertex_blue(Surface s) { return int(s.vertex_colour.b * 255.0 + 0.5); }

struct Head { vec3 forward, right, up; };

// Only for a material that binds both axes.
Head head_axes() {
  vec3 forward = head_way(material.head_forward), right = head_way(material.head_right);
  return Head(forward, right, cross(right, forward));
}
`;

/** A line takes its slot's colour over a darkened base, so it never reads as a black stroke. */
export const INK = `
vec3 inked(vec3 c, vec3 line) {
  float peak = max(c.r, max(c.g, c.b)), low = min(c.r, min(c.g, c.b));
  float saturation = (peak - low) / (peak + 1e-4);
  return line * c * (0.6 + 0.2 * (saturation - peak));
}
`;

/** Nothing lights an outline, so it is drawn dimmer than ink on a surface. Needs `INK` and `slot`. */
export const OUTLINE = "vec3 outline(Surface s, vec3 line) { return 0.7 * inked(s.colour, material.line[slot]); }";

/**
 * The seven bands a surface turns through, from deep shade to full light, and what each multiplies the base colour by.
 * Two of the steps between them are wide gradients and four are narrow, so a cel edge keeps a thin warm line.
 */
export const RAMP = `
struct Bands { float deep, shade, turn, shallow, glow, front, white; };

Bands bands_at(float x, float softness) {
  // Never narrower than the pixel, so a hard step does not alias. Past 0.3 the steps would overlap.
  float k = clamp(max(softness, 0.75 * fwidth(x)), 1e-4, 0.3);
  // The narrow steps sit a third of the way either side of the terminator. Each band starts where the last one ends.
  const float third = 1.0 / 3.0;
  float shade = past(x, -1.0, -third - k);
  float turn = past(x, -third - 0.5 * k, -third + 0.5 * k);
  float shallow = past(x, -third + 0.5 * k, third - 0.5 * k);
  float glow = past(x, third - 0.5 * k, third + 0.5 * k);
  float front = past(x, third + 0.5 * k, third + 1.5 * k);
  float white = past(x, third + 1.5 * k, 1.0 + 0.5 * k);
  return Bands(1.0 - shade, shade - turn, turn - shallow, shallow - glow, glow - front, front - white, white);
}

// A cast shadow walks the lit bands back through the same steps, instead of darkening them:
// to the glow by half shadow, then to the turn.
Bands covered_by(Bands b, float open) {
  float bright = clamped(2.0 * open - 1.0), lit = clamped(2.0 * open);
  b.glow += (1.0 - bright) * (b.front + b.white);
  b.front *= bright;
  b.white *= bright;
  b.turn += (1.0 - lit) * (b.shallow + b.glow);
  b.shallow *= lit;
  b.glow *= lit;
  return b;
}

// A high key shades what faces down sooner than its angle alone would.
float underside(float ndl, vec3 n, vec3 toward, vec3 up) {
  float height = min(3.0 * dot(toward, up), 1.0);
  return (ndl + 1.0) * clamped(dot(n, up) - 0.5 * height + 1.5) - 1.0;
}

// The scene tints cloth and hair by band. Skin keeps its material's own colours.
vec3 tint_of(int band) { return mix(scene.tints[band], vec3(1.0), facts.skin); }

vec3 light_through(Bands b, int slot, vec3 key) {
  vec3 shadow = material.shadow[slot], shallow = material.shallow[slot];
  // Where neither a colour nor a skin slot is stated, estimated skin takes the warm pair by its share.
  if (material.known.x == 0) shadow = mix(shadow, ${glsl(UNKNOWN.skinShadow)}, facts.skin);
  if (material.known.y == 0) shallow = mix(shallow, ${glsl(UNKNOWN.skinShallow)}, facts.skin);
  vec3 dark = shadow * (tint_of(0) * b.deep + tint_of(1) * b.shade)
            + shallow * (tint_of(2) * b.turn + tint_of(3) * b.shallow);
  vec3 bright = tint_of(4) * b.glow + tint_of(5) * b.front + b.white;
  // A key past white brightens only the lit side.
  float peak = max(key.r, max(key.g, key.b));
  return key * bright + key / max(peak, 1.0) * dark;
}

// Cloth and hair deepen toward their own hue as they turn from the key.
vec3 pigment_of(vec3 c, vec3 smooth_normal, vec3 normal, vec3 toward) {
  float luma = dot(c, vec3(0.29, 0.6, 0.11));
  float ndl = dot(normal, toward), broad = dot(smooth_normal, toward);
  // Trust the wrapped angle only where the mapped normal agrees with the form.
  float agree = clamped(1.0 - 3.0 * (broad - ndl));
  agree = min(2.0 * agree * sqrt(agree), 1.0);
  float share = 0.5 * ((0.5 * ndl + 0.5) * agree + clamped(ndl));
  vec3 whole = c / max(1.0, max(c.r, max(c.g, c.b)));
  vec3 deep = pow(max(whole, vec3(1e-5)), vec3(mix(1.44 + 0.29 * luma, 1.0, share)));
  return mix(0.5 * (c + deep), deep, clamped(broad));
}

// Nearly linear, with a short shoulder: the flat colours of the game keep their painted value.
vec3 graded(vec3 c) {
  c = max(c, vec3(0.0)) * scene.gain;
  float room = 1.0 - scene.shoulder;
  return min(c, vec3(scene.shoulder)) + room * (1.0 - exp(-max(c - scene.shoulder, vec3(0.0)) / room));
}

vec3 ambient_at(vec3 n, Light l) { return mix(l.ground, l.sky, dot(n, l.up) * 0.5 + 0.5) * scene.ambient; }
`;
