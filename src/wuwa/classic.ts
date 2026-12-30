import { costume } from "./costume.js";

/** Extra surface inputs and lighting for a classic body. All colours are linear. */
export const classic = {
  facts: { ramp: "float" },
  afterNormalMap: `
  if (has_light && material.family == 0) facts.ramp = clamp(lit.g, 0.0, 1.0);
  if (material.skin_control.x > 0.0) {
    float signal = material.skin_control.z < 0.0 ? lit.r : material.skin_control.z;
    facts.flesh = facts.skin = mix(signal, 1.0, material.skin_control.y);
    facts.returned = material.skin_scattering;
  }
  if (bumped && (material.sheet & 1) != 0) facts.metal = packed.b;`,

  shade: `${costume}
// Estimated skin response in linear light. The rooms supply the main shadow threshold and softness.
const float FORM_WEIGHT = 0.78;
// Angular widths in N dot L. Red light reaches farther across the shadow edge.
const vec3 SCATTER_WIDTH = vec3(0.26, 0.14, 0.08);
const vec3 SCATTER_TINT = vec3(2.9, 1.12, 0.84);

float skin_day(float edge, float width, float footprint, float weight) {
  // The room sets the cel band. Never make its transition narrower than the pixel footprint.
  const float core_width = 0.12; // Minimum half-width in N dot L.
  const float scatter_width = 0.48;
  float core = max(footprint, sqrt(0.52 * width * width + core_width * core_width));
  float broad = sqrt(width * width + scatter_width * scatter_width);
  return mix(smoothstep(-core, core, edge), smoothstep(-broad, broad, edge), 0.58 * weight);
}

vec3 skin_scatter(Light l, float edge, float width, float lit, float visibility) {
  vec3 colour = material.skin_control.x > 0.0
      ? mix(material.scattering, material.skin_scattering, facts.skin)
      : mix(SUBSURFACE, SKIN_SUBSURFACE, facts.skin);
  vec3 radius = sqrt(width * width + SCATTER_WIDTH * SCATTER_WIDTH);
  vec3 wrapped = smoothstep(-radius, radius, vec3(edge) + 0.58 * SCATTER_WIDTH);
  // Only the light missing from the direct response can fill a penumbra.
  float missing = (1.0 - lit) + 0.38 * lit * (1.0 - visibility);
  return colour * l.key_colour * SCATTER_TINT * wrapped * missing;
}

vec3 shade(Surface s, Light l) {
  float ndl = dot(s.normal, l.key);
  bool masked = (has_light && material.family == 0) || material.skin_control.x > 0.0;
  float skin = masked ? facts.skin * (1.0 - facts.metal) : 0.0;
  // Keep the band stable under fine normal detail while the highlights follow it.
  float diffuse = mix(ndl, dot(facts.form_normal, l.key), FORM_WEIGHT * skin);
  float visibility = visibility_at(l, diffuse);
  float edge = diffuse - scene.terminator;
  float footprint = 0.5 * fwidth(diffuse);
  float width = max(max(edge_softness(), footprint), 1e-5);
  float ramp = smoothstep(-width, width, edge);
  float lit = skin_day(edge, width, footprint, facts.ramp);
  float day = mix(ramp, lit, skin) * mix(LIT_FALL, 1.0, clamp(diffuse, 0.0, 1.0)) * visibility;

  float shoulder = 1.0 - smoothstep(0.0, max(0.32, width), abs(edge));
  vec3 fallback = mix(SUBSURFACE, SKIN_SUBSURFACE, facts.skin) * (shoulder * (1.0 - 0.65 * ramp) * (1.0 - facts.flesh));
  vec3 scatter = (masked ? skin_scatter(l, edge, width, lit, visibility) : fallback) * visibility;
  vec3 colour = toon(s, l, diffuse, day, masked ? skin : facts.skin, scatter);
  vec3 shine = surface_shine(s, l, highlight_angle(s, l));
  float open = opened();
  if (material.fabric != 0) colour = fabric_light(s, l, day, masked ? facts.skin : 0.0, colour, open);
  if (material.source_ball.w > 0.0) colour += local_spill(s);
  return colour + shine * facts.shine * day * open;
}`,
} as const;
