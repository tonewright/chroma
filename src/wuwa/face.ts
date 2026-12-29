import { ChromaError } from "../error.js";
import type { Vec3 } from "@tonewright/scena";

/** Directions in the posed mesh's coordinates. Supply both perpendicular axes for a face distance map. */
export type HeadAxes = {
  /** Out through the nose. */
  readonly forward: Vec3;
  /** Toward the character's right ear. */
  readonly right: Vec3;
};

function unit(axis: Vec3): Vec3 {
  const size = Math.hypot(...axis);
  if (axis.length !== 3 || !Number.isFinite(size) || size === 0) throw new ChromaError("INVALID_AXES");
  return [axis[0] / size, axis[1] / size, axis[2] / size];
}

export function headValues(head: HeadAxes) {
  const forward = unit(head.forward);
  const right = unit(head.right);
  const dot = forward[0] * right[0] + forward[1] * right[1] + forward[2] * right[2];
  const maxSkew = 0.001; // Absolute cosine tolerance for rounded pose matrices.
  if (Math.abs(dot) > maxSkew) throw new ChromaError("SKEWED_AXES");
  return { head_forward: forward, head_right: right };
}

export const rounded = `
vec3 rounded_normal(Surface s) {
  if (material.ball.w <= 0.0) return s.normal;
  vec3 radial = s.eye - to_eye(material.ball.xyz);
  if (dot(radial, radial) < 1e-12) return s.normal;
  return normalize(mix(s.normal, normalize(radial), scene.round));
}`;

export const faceShade = `
// Reconstruct the threshold before comparing it to the light angle. A single
// bilinear lookup can still return discrete 8-bit steps on a magnified cheek.
float face_threshold(vec2 uv, float centre) {
  // Limit the footprint in both texels and UV space to preserve narrow features on small maps.
  const float max_texels = 7.0;
  const float max_uv = 0.008;
  vec2 radius = min(max_texels / vec2(textureSize(face_distance, 0)), vec2(max_uv));
  vec2 a = radius * vec2(1.0, 0.375);
  vec2 b = radius * vec2(-0.375, 1.0);
  vec2 c = (a + b) * 0.40;
  vec2 d = (a - b) * 0.40;
  float inner = texture(face_distance, uv + c).r + texture(face_distance, uv - c).r
              + texture(face_distance, uv + d).r + texture(face_distance, uv - d).r;
  float outer = texture(face_distance, uv + a).r + texture(face_distance, uv - a).r
              + texture(face_distance, uv + b).r + texture(face_distance, uv - b).r;
  return (centre * 2.0 + inner * 2.0 + outer) / 14.0;
}

float face_day(Surface s, Light l, out float weight) {
  vec3 forward = normalize(to_eye_direction(material.head_forward));
  vec3 right = normalize(to_eye_direction(material.head_right));
  vec2 key = vec2(dot(l.key, forward), dot(l.key, right));
  // Azimuth is undefined at the poles. Fade to the fitted surface there.
  float horizontal = length(key);
  float angle = acos(clamp(key.x / max(horizontal, 1e-6), -1.0, 1.0)) / 3.14159265;
  float side = smoothstep(-0.04, 0.04, key.y);
  // Only filter both sides near the centre line. The optional contour
  // reads both centre texels to place the shadow and its opposite ridge.
  vec2 flipped = vec2(1.0 - s.uv.x, s.uv.y);
  vec4 front = texture(face_distance, s.uv);
  vec4 back = side < 1.0 || material.contour != 0 ? texture(face_distance, flipped) : vec4(0.0);
  float direct = side > 0.0 ? face_threshold(s.uv, front.r) : 0.0;
  float mirrored = side < 1.0 ? face_threshold(flipped, back.r) : 0.0;
  float edge = mix(mirrored, direct, side) - angle;
  // A low key draws a firmer cheek edge. Keep its transition continuous
  // as the light climbs and the projected angular gradient flattens.
  float width = max(mix(0.019, 0.011, horizontal), 0.65 * fwidth(edge));
  weight = front.a * smoothstep(0.06, 0.22, horizontal);
  float day = smoothstep(-width, width, edge);
  if (material.contour == 0) return day;

  // The slope facing the light catches it after the main plane has turned
  // away. Use the opposite side of the same gradient to place that accent.
  float detail = mix(back.b, front.b, side);
  float limit = min(0.43, 0.07 + angle * 0.92);
  float spread = max(0.04, fwidth(detail));
  float relief = 1.0 - smoothstep(limit - spread, limit + spread, detail);
  float strength = smoothstep(0.0, 0.20, abs(key.y));
  float ridge = mix(front.b, back.b, side);
  float ridgeWidth = max(0.016, 0.65 * fwidth(ridge));
  float glint = 1.0 - smoothstep(0.014 - ridgeWidth, 0.014 + ridgeWidth, ridge);
  float rear = smoothstep(0.36, 0.60, angle) * (1.0 - smoothstep(0.72, 0.90, angle));
  // A peak above the primary threshold on the shaded cheek admits a
  // second patch of direct light. Mirror both fields with the key. Fade
  // the patch as the key moves behind the head, independently of the ridge.
  float excess = detail - mix(back.r, front.r, side);
  float feather = max(0.04, fwidth(excess));
  float cheek = smoothstep(0.32 - feather, 0.32 + feather, excess);
  cheek *= smoothstep(0.17, 0.40, angle) * (1.0 - smoothstep(0.50, 0.68, angle));
  float accent = strength * max(0.72 * rear * glint, 0.78 * cheek);
  return mix(accent, 1.0 - 0.96 * strength * relief, day);
}

// Project the foreground silhouette toward the key. Spread the samples
// across the penumbra, leaving gaps between locks open.
float fringe_shadow(Light l) {
  vec2 shift = l.key.xy * mix(14.0, 23.0, 1.0 - abs(l.key.z));
  vec2 a = vec2(1.5, 0.75), b = vec2(-0.75, 1.5);
  float centre = foreground_at(shift);
  float sides = foreground_at(shift + a) + foreground_at(shift - a)
              + foreground_at(shift + b) + foreground_at(shift - b);
  return (2.0 * centre + sides) / 6.0;
}

// The painted threshold already describes self-shadow. Keep cast shadows from
// the fringe, without tracing a second short shadow across the nose and lips.
vec3 painted_face(Surface s, Light l, vec3 form, float day) {
  vec3 ambient = mix(l.ground, l.sky, 0.60 + 0.22 * dot(form, l.up));
  vec3 bounce = ambient * mix(scene.shadow, scene.shadow_warm, facts.skin);
  vec3 fill = l.fill_colour * vec3(0.56, 0.42, 0.40);
  fill *= 1.0 + 0.24 * dot(form, l.fill);
  vec3 direct = l.key_colour * vec3(2.34, 1.30, 1.84);
  direct *= 0.94 + 0.06 * dot(form, l.key);
  float open = 1.0 - closed() * scene.diffuse_occlusion * 0.24;
  float facing = clamp(dot(form, s.toward), 0.0, 1.0);
  float edge = 4.0 * day * (1.0 - day);
  // Shape the centre and jaw with the fitted surface. Keep the angular map
  // in charge of the light boundary even on a sharply modelled nose.
  float curve = material.ball.w > 0.0 ? facing * facing : 0.0;
  // A warm return from below separates the jaw from the cooler sky fill.
  float down = clamp(0.5 - 0.5 * dot(form, l.up), 0.0, 1.0);
  fill += l.sky * vec3(0.44, 0.22, 0.21) * curve;
  fill += l.ground * scene.bounce_warm * (0.84 * down * down * facts.skin);
  direct *= 1.0 + 0.46 * curve;
  vec3 warmth = vec3(0.19, 0.044, 0.052) * l.key_colour * facts.skin * edge;
  // Narrow, dark painted details absorb more of the key than nearby skin.
  float ink = smoothstep(0.05, 0.32, max(s.colour.r, max(s.colour.g, s.colour.b)));
  vec3 base = s.colour * (bounce + fill + direct * day * mix(0.44, 1.0, ink) + warmth);
  return base * open + edge_light(s, l, day, open * open) + room_light(s);
}

vec3 shade(Surface s, Light l) {
  vec3 form = rounded_normal(s);
  float ndl = dot(form, l.key);
  float shadow = shadow_at(ndl);
  float day = terminated(ndl) * (1.0 - max(shadow, contact_at(l)));
  vec3 rounded = toon(s, l, ndl, day, facts.skin, scatter_band(ndl, facts.skin));
  rounded += smooth_shine(s, l, day);
  if (!has_face_distance) return rounded;

  float weight;
  float fringe = fringe_shadow(l) * scene.contact_strength;
  float painted = face_day(s, l, weight) * (1.0 - max(0.80 * shadow, fringe));
  return mix(rounded, painted_face(s, l, form, painted), weight);
}`;
