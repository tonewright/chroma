import { ChromaError } from "./error.js";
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

/** A head axis as a direction in the eye's space. */
export const HEAD_WAY = `
vec3 head_way(vec3 axis) { return normalize(to_eye_direction(axis)); }
`;

/** The head axes of front hair, or undefined for any other part. */
export function fringeHead({ kind, fringe, head }: {
  readonly kind: string | null; readonly fringe?: boolean; readonly head?: HeadAxes;
}): HeadAxes | undefined {
  if (!fringe) return undefined;
  if (kind !== "Hair" || !head) throw new ChromaError("INVALID_FRINGE");
  return head;
}

/** The fitted sphere as `material.ball`: its centre, then 1 if there is one. */
export function ballValue(sphere?: readonly [number, number, number, number]) {
  const [x, y, z] = sphere ?? [0, 0, 0];
  if (![x, y, z].every(Number.isFinite)) throw new ChromaError("INVALID_CENTRE");
  return [x, y, z, sphere ? 1 : 0] as const;
}

/** A face's normal turned toward its fitted sphere by a share. Needs `material.ball`. */
export const ROUNDED = `
vec3 rounded_normal(Surface s, float share) {
  if (material.ball.w <= 0.0) return s.normal;
  vec3 radial = s.eye - to_eye(material.ball.xyz);
  if (dot(radial, radial) < 1e-12) return s.normal;
  return normalize(mix(s.normal, normalize(radial), share));
}`;
