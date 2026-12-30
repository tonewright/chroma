import { shading } from "@tonewright/scena";
import { ROUNDED } from "../head.js";
import { INK, OUTLINE, PARTS, RAMP, shared } from "./ramp.js";
import { SLOTS } from "./slots.js";

/**
 * A head's bands, by a painted distance map where the light swings round it and by its normal elsewhere.
 * Red holds the angle the key must be within, green how soft that edge is, blue a cheek light and alpha the map's share.
 */
const HEAD = `${ROUNDED}
Bands mixed(Bands a, Bands b, float t) {
  return Bands(mix(a.deep, b.deep, t), mix(a.shade, b.shade, t), mix(a.turn, b.turn, t), mix(a.shallow, b.shallow, t),
               mix(a.glow, b.glow, t), mix(a.front, b.front, t), mix(a.white, b.white, t));
}

// The bands by the angle of the key round the head, over pi. The share says how much of them applies.
Bands painted_bands(Surface s, Light l, float softness, out float share) {
  Head head = head_axes();
  // A key overhead has no side, so its height counts as light from the front.
  vec2 key = vec2(dot(l.key, head.forward) + 0.5 * abs(dot(l.key, head.up)), dot(l.key, head.right));
  float angle = acos(clamp(key.x * inversesqrt(max(dot(key, key), 1e-8)), -1.0, 1.0)) / 3.14159265;
  // The map is painted for one side. Ease the swap where the key crosses the nose.
  float mirrored = smoothstep(-0.03, 0.03, key.y);
  vec4 here = texture(face_distance, s.uv);
  vec4 at = mix(here, texture(face_distance, vec2(1.0 - s.uv.x, s.uv.y)), mirrored);
  // Brows, teeth and tongue lie off the map, and hold an angle for each side in their second UVs.
  bool mapped_here = material.coded == 0 || (vertex_blue(s) & 16) != 0;
  float reach = mapped_here ? at.r : mix(s.uv2.x, s.uv2.y, mirrored);
  share = mapped_here ? at.a : 1.0;

  // Green between 0.4 and 0.95 asks for a soft edge, firmer as it rises. Any other value asks for a hard one.
  float green = at.g > 0.4 && at.g < 0.95 ? at.g : here.g;
  float width = green < 0.4 || green > 0.95 ? 0.0 : mix(softness, 0.025, past(green, 0.5, 0.9));
  width = max(width, max(0.5 * fwidth(reach), 0.006));
  // A softer edge pulls the angles together, so its steps still fit round the head.
  float edge = 0.6 + 1.2 * (reach - 0.5) / (1.0 + 4.0 * width);
  float front = past(angle, edge - 2.0 * width - 0.125, edge - 2.0 * width);
  float glow = past(angle, edge - 2.0 * width, edge - width);
  float shade = past(angle, edge - width, edge);
  return Bands(0.0, shade, 0.0, 0.0, glow - shade, front - glow, 1.0 - front);
}

vec3 head_light(Surface s, Light l, vec3 n, float open, float fringe) {
  float softness = material.softness[slot];
  Bands bands = covered_by(bands_at(underside(dot(n, l.key), n, l.key, l.up), softness), min(open, 1.0 - fringe));
  if (has_face_distance) {
    float share;
    Bands painted = painted_bands(s, l, softness, share);
    Bands shaded = Bands(0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0);
    bands = mixed(bands, mixed(painted, shaded, fringe), share);
  }
  return light_through(bands, slot, l.key_colour);
}
`;

// The surface follows the head's form three quarters of the way.
const FORM = "rounded_normal(s, 0.75)";
const values = { ...shared.values, ball: "vec4", head_forward: "vec3", head_right: "vec3" } as const;

/** A face. `ink` is the base again, read for the alpha that masks a nose line drawn from the front. */
export const face = shading({
  name: "zzz.face",
  textures: ["face_distance", "ink"],
  values: { ...values, line: `vec3[${SLOTS}]`, nose: "vec2" },
  scene: shared.scene,
  facts: shared.facts,
  until: "zzz.body",
  surface: `${PARTS}${INK}
int slot;

void surface(inout Surface s, Light l) {
  facts.form_normal = s.normal;
  // The two low bits of a coded vertex pick one of a face's three slots. Only the first is skin.
  slot = material.coded != 0 ? min(vertex_blue(s) & 3, 2) : 0;
  facts.skin = material.coded == 0 || (slot == 0 && s.vertex_colour.a < 0.5) ? 1.0 : 0.0;
}`,
  shade: `${RAMP}${HEAD}
// The nose line shows from the front and fades as the profile draws the nose itself.
vec3 nosed(Surface s) {
  if (!has_ink) return s.colour;
  Head head = head_axes();
  float limit = mix(material.nose.y, material.nose.x, past(dot(head.up, s.toward), -0.85, -0.1));
  float seen = past(dot(head.forward, s.toward), limit, limit + 0.02);
  float mark = texture(ink, s.uv).a;
  vec3 stroke = s.colour * mix(inked(s.colour, material.line[slot]), vec3(1.0), mark);
  return mix(s.colour, stroke, smoothstep(mark - 0.05, mark + 0.05, seen));
}

// The map's blue catches a key from ahead on the cheeks.
vec3 cheek_light(Surface s, Light l) {
  Head head = head_axes();
  vec2 key = vec2(dot(l.key, head.forward), dot(l.key, head.right));
  key *= inversesqrt(max(dot(key, key), 1e-8));
  float ahead = key.x > 0.0 ? 1.0 - past(abs(key.y), 0.55, 0.8) : 0.0;
  float side_on = 1.0 - past(abs(dot(head.right, s.toward)), 0.1, 1.2);
  return ahead * side_on * texture(face_distance, s.uv).b * material.shallow[0];
}

vec3 shade(Surface s, Light l) {
  vec3 n = ${FORM};
  vec2 way = l.key.xy * scene.fringe_reach;
  float fringe = 0.5 * foreground_at(way) + 0.25 * (foreground_at(way * 1.12) + foreground_at(way * 0.88));
  fringe = smoothstep(0.35, 0.65, fringe);
  // The map already paints the head's own shadow, so then only the fringe casts on it.
  vec3 light = head_light(s, l, n, has_face_distance ? 1.0 : reaches(dot(n, l.key)), fringe);
  if (has_face_distance) light += cheek_light(s, l) * (1.0 - fringe);
  vec3 base = nosed(s);
  base = mix(pigment_of(base, s.normal, s.normal, l.key), base, facts.skin);
  return graded(base * (0.96 * light + ambient_at(n, l)));
}`,
  outline: OUTLINE,
});

/** Eyes, brows and lashes: a head's light on the first slot, coloured by a palette the vertices' red picks from. */
export const eye = shading({
  name: "zzz.eye",
  textures: ["face_distance", "palette"],
  values,
  scene: shared.scene,
  facts: shared.facts,
  until: "zzz.face",
  surface: `${PARTS}
const int slot = 0;

void surface(inout Surface s, Light l) {
  facts.form_normal = s.normal;
  if (material.coded != 0 && has_palette) {
    // Sixteen rows of sixteen from the top left, stored at half strength.
    int at = vertex_red(s);
    s.colour *= 2.0 * texelFetch(palette, ivec2(at & 15, at >> 4), 0).rgb;
  }
}`,
  shade: `${RAMP}${HEAD}
vec3 shade(Surface s, Light l) {
  vec3 n = ${FORM};
  // The fringe leaves its shadow off, so the eyes stay bright under it.
  vec3 light = head_light(s, l, n, 1.0, 0.0);
  return graded(pigment_of(s.colour, s.normal, s.normal, l.key) * (0.96 * light + ambient_at(n, l)));
}`,
});
