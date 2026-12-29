import { shading, type Vec3 } from "@tonewright/scena";

/** A soft local light in posed mesh space. Radius uses scene units and colour is linear RGB. */
export type Spill = {
  readonly centre: Vec3;
  readonly radius: number;
  readonly colour: Vec3;
};

export function spillValues({ centre, radius, colour }: Spill) {
  if (centre.length !== 3 || !centre.every(Number.isFinite) || !Number.isFinite(radius) || radius <= 0 ||
      colour.length !== 3 || !colour.every(x => Number.isFinite(x) && x >= 0)) {
    throw new RangeError("Expected finite spill coordinates, a positive radius and nonnegative light.");
  }
  return { source_ball: [...centre, radius], spill: colour };
}

/** Base texture times linear material colour, before the room's bloom and tone curve. */
export const emissive = shading({
  name: "wuwa.emissive",
  shade: "vec3 shade(Surface s, Light l) { return s.colour; }",
});

/** Classic costume highlights and a bounded approximation of nearby emissive light. */
export const costume = `
vec3 fabric_light(Surface s, Light l, float day, float skin) {
  vec3 reflected = reflect(-s.toward, s.normal);
  float sky = smoothstep(-0.45, 0.6, dot(reflected, l.up));
  float facing = clamp(dot(s.normal, s.toward), 0.0, 1.0);
  float grazing = 1.0 - facing;
  // A soft studio strip across the reflected sky gives bent trim a
  // continuous highlight. Widen it when the normal varies within a pixel.
  float offset = dot(reflected, l.up) - 0.36;
  float width = 0.08 + 0.26 * facts.rough;
  float span = max(width, fwidth(offset));
  float strip = (1.0 - smoothstep(0.0, span, abs(offset))) * width / span;
  float metal = smoothstep(0.22, 0.82, facts.metal);
  vec3 environment = mix(l.ground, l.sky, sky * sky);
  // Carry the softbox around curved trim as the camera moves. Keep a
  // broad shoulder under the bright strip for subpixel changes in slope.
  float shoulder = exp2(-3.0 * offset * offset);
  vec3 polished = mix(vec3(0.82), s.colour, 0.52)
                * (environment * 0.58 + l.sky * (strip * 13.0 + shoulder * 0.88)
                   + l.key_colour * day * 0.36);

  // The grazing lobe follows the weave. The broader sky return survives
  // missing tangents and keeps folded fabric legible in shade.
  float across = dot(s.tangent.xyz, reflected);
  float weave = dot(s.tangent.xyz, s.tangent.xyz) > 1e-8 ? exp2(-9.0 * across * across) : 0.0;
  vec3 thread = mix(s.colour, sqrt(max(s.colour, vec3(0.0))), 0.24);
  vec3 satin = thread * (l.sky * (0.16 + grazing * 0.52)
             + l.key_colour * day * (0.12 + 0.44 * grazing) * weave);
  if (material.fabric == 2) {
    float back = max(0.0, -dot(s.normal, l.key));
    satin += thread * l.key_colour * (0.36 * back * back);
  }
  return mix(satin * (1.0 - skin), polished, metal);
}

vec3 local_spill(Surface s) {
  vec3 delta = to_eye(material.source_ball.xyz) - s.eye;
  float radius = material.source_ball.w;
  vec3 unit_delta = delta / radius;
  float falloff = max(0.0, 1.0 - dot(unit_delta, unit_delta));
  return material.spill * s.colour * falloff * falloff;
}
`;
