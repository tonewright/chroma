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
  if (axis.length !== 3 || !Number.isFinite(size) || size === 0) throw new RangeError("Invalid head axes.");
  return [axis[0] / size, axis[1] / size, axis[2] / size];
}

export function headValues(head: HeadAxes) {
  const forward = unit(head.forward);
  const right = unit(head.right);
  const dot = forward[0] * right[0] + forward[1] * right[1] + forward[2] * right[2];
  if (Math.abs(dot) > 0.001) throw new RangeError("Expected perpendicular head axes.");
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
float face_day(Surface s, Light l, float ndl, out float weight) {
  weight = 0.0;
  float rounded = terminated(ndl);
  if (!has_face_distance) return rounded;

  vec3 forward = normalize(to_eye_direction(material.head_forward));
  vec3 right = normalize(to_eye_direction(material.head_right));
  vec2 key = vec2(dot(l.key, forward), dot(l.key, right));
  // Azimuth is undefined at the poles. Fade to the fitted surface there.
  float horizontal = length(key);
  float angle = acos(clamp(key.x / max(horizontal, 1e-6), -1.0, 1.0)) / 3.14159265;
  vec4 direct = texture(face_distance, s.uv);
  float mirrored = texture(face_distance, vec2(1.0 - s.uv.x, s.uv.y)).r;
  float side = smoothstep(-0.04, 0.04, key.y);
  float edge = mix(mirrored, direct.r, side) - angle;
  float width = max(0.018, 0.5 * fwidth(edge));
  float painted = smoothstep(-width, width, edge);
  weight = direct.a * smoothstep(0.06, 0.22, horizontal);
  return mix(rounded, painted, weight);
}

vec3 shade(Surface s, Light l) {
  vec3 way = rounded_normal(s);
  float ndl = dot(way, l.key);
  float weight;
  float day = face_day(s, l, ndl, weight) * visibility_at(l, ndl);
  vec3 colour = toon(s, l, ndl, day, facts.skin, scatter_band(ndl, facts.skin));
  vec3 bounce = mix(l.ground, l.sky, 0.58) * vec3(1.0, 0.74, 0.69);
  colour += weight * facts.skin * s.colour * (bounce * 0.46 + l.key_colour * day * 0.14);
  return colour + smooth_shine(s, l, day);
}`;
