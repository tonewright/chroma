import { ChromaError } from "../error.js";
import { isColour } from "../numbers.js";
import { shading, type Vec3 } from "@tonewright/scena";
import { scene } from "./scene.js";
import { keepHue } from "./tones.js";

/** A soft local light in posed mesh space. Radius uses scene units and colour is linear RGB. */
export type Spill = {
  readonly centre: Vec3;
  readonly radius: number;
  readonly colour: Vec3;
};

export function spillValues({ centre, radius, colour }: Spill) {
  if (centre.length !== 3 || !centre.every(Number.isFinite)) throw new ChromaError("INVALID_SPILL_CENTRE");
  if (!Number.isFinite(radius) || radius <= 0) throw new ChromaError("INVALID_SPILL_RADIUS");
  if (!isColour(colour)) throw new ChromaError("INVALID_SPILL_COLOUR");
  return { source_ball: [...centre, radius], spill: colour };
}

/** Self-lit colour with an optional bright core, before the room's bloom and tone curve. */
export const emissive = shading({
  name: "wuwa.emissive",
  values: { core: "vec3" },
  scene,
  shade: `${keepHue}
vec3 shade(Surface s, Light l) {
  // A pale centre can emit at higher intensity while saturated tips
  // keep their painted colour. Do this before bloom and exposure.
  float shared_light = min(s.colour.r, min(s.colour.g, s.colour.b));
  return keep_hue(s.colour + material.core * smoothstep(0.18, 0.92, shared_light));
}`,
});

/** Classic costume highlights and a bounded approximation of nearby emissive light. */
export const costume = `
vec3 fabric_light(Surface s, Light l, float day, float skin, vec3 base, float open) {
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
  vec3 tangent = s.tangent.xyz - s.normal * dot(s.normal, s.tangent.xyz);
  float length2 = dot(tangent, tangent);
  float across = dot(tangent, reflected) * inversesqrt(max(length2, 1e-10));
  float weave = length2 > 1e-10 ? exp2(-9.0 * across * across) : 0.0;
  vec3 thread = mix(s.colour, sqrt(max(s.colour, vec3(0.0))), 0.24);
  vec3 satin = thread * (l.sky * (0.16 + grazing * 0.52)
             + l.key_colour * day * (0.12 + 0.44 * grazing) * weave);
  // Deep folds in a dyed weave absorb more of the diffuse sky.
  if (material.fabric == 1) {
    float peak = max(s.colour.r, max(s.colour.g, s.colour.b));
    vec3 dye = (s.colour + 0.03) / (peak + 0.03);
    float depth = 1.0 - smoothstep(0.18, 0.92, peak);
    float cloth = (1.0 - metal) * (1.0 - skin);
    float fold = clamp(0.5 - 0.5 * dot(facts.form_normal, l.up), 0.0, 1.0);
    float density = min(0.75, 0.34 * depth + fold * (0.72 - 0.35 * day));
    base *= mix(vec3(1.0), dye * dye * 0.76, density * cloth);
    satin *= mix(dye, vec3(1.0), day);
  }
  if (material.fabric == 2) {
    float back = max(0.0, -dot(s.normal, l.key));
    satin += thread * l.key_colour * (0.36 * back * back);
  }
  return base + mix(satin * (1.0 - skin), keep_hue(polished), metal) * open;
}

vec3 local_spill(Surface s) {
  vec3 delta = to_eye(material.source_ball.xyz) - s.eye;
  float radius = material.source_ball.w;
  vec3 unit_delta = delta / radius;
  float d2 = dot(unit_delta, unit_delta);
  // A finite source wraps around shallow folds. Use the unperturbed
  // normal to avoid sparkle and keep the response finite at its centre.
  const float source_radius_squared = 0.12; // In units of the receiver cutoff squared.
  float incident = dot(facts.form_normal, unit_delta) * inversesqrt(d2 + source_radius_squared);
  float wrap = smoothstep(-0.85, 0.35, incident);
  // A broad shoulder carries reflected light out from the direct pool.
  // Both lobes have zero slope at the receiver's cutoff.
  float pool = max(0.0, 1.0 - d2);
  float diffuse = 1.0 - smoothstep(0.0, 1.0, d2);
  const float diffuse_share = 0.32;
  return material.spill * s.colour * (diffuse_share * diffuse + (1.0 - diffuse_share) * pool * pool * wrap);
}
`;
