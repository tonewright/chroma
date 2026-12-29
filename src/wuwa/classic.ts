import { costume } from "./costume.js";

/** Extra surface inputs and lighting for a classic body. All colours are linear. */
export const classic = {
  facts: { ramp: "float" },
  afterNormalMap: `
  if (has_light && material.family == 0) facts.ramp = clamp(lit.g, 0.0, 1.0);
  if (material.skin_control.x > 0.0) {
    float signal = material.skin_control.z < 0.0 ? lit.r : material.skin_control.z;
    facts.skin = mix(signal, 1.0, material.skin_control.y);
  }
  if (bumped && (material.sheet & 1) != 0) facts.metal = packed.b;`,

  shade: `${costume}
// Estimated skin response in linear light. The rooms supply the main shadow threshold and softness.
const float FORM_WEIGHT = 0.78;
const float FALLBACK_SMOOTHNESS = 0.55;
// Angular widths in N dot L. Red light reaches farther across the shadow edge.
const vec3 SCATTER_WIDTH = vec3(0.52, 0.27, 0.16);
const vec3 SCATTER_TINT = vec3(2.9, 1.12, 0.84);
const vec3 REFLECTED_TINT = vec3(0.13, 0.06, 0.16);
const vec3 KEY_TINT = vec3(0.27, 0.18, 0.16);

float skin_day(float edge, float width, float footprint, float weight) {
  // The room sets the cel band. Never make its transition narrower than the pixel footprint.
  const float core_width = 0.145; // Minimum half-width in N dot L.
  const float scatter_width = 0.48;
  float core = max(footprint, sqrt(0.52 * width * width + core_width * core_width));
  float broad = sqrt(width * width + scatter_width * scatter_width);
  return mix(smoothstep(-core, core, edge), smoothstep(-broad, broad, edge), mix(0.20, 0.58, weight));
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

vec3 skin_shine(Surface s, Light l, float along) {
  float smoothness = facts.responds > 0.5 ? 1.0 - facts.rough : FALLBACK_SMOOTHNESS;
  float sheen = pow(along, 12.0);
  float peak = pow(along, mix(44.0, 115.0, smoothness));
  vec3 tint = mix(vec3(1.0), s.colour, 0.4);
  vec3 specular = tint * (0.21 * sheen) + 0.32 * peak;
  if (scene.environment != 0) specular += vec3(0.38 * peak);
  return l.key_colour * specular * smoothness;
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
  float width = max(max(scene.softness, footprint), 1e-5);
  float ramp = smoothstep(-width, width, edge);
  float lit = skin_day(edge, width, footprint, facts.ramp);
  float day = mix(ramp, lit, skin) * mix(LIT_FALL, 1.0, clamp(diffuse, 0.0, 1.0)) * visibility;

  float shoulder = 1.0 - smoothstep(0.0, max(0.32, width), abs(edge));
  vec3 fallback = mix(SUBSURFACE, SKIN_SUBSURFACE, facts.skin) * shoulder * (1.0 - 0.65 * ramp);
  vec3 scatter = (masked ? skin_scatter(l, edge, width, lit, visibility) : fallback) * visibility;
  vec3 colour = toon(s, l, diffuse, day, masked ? skin : facts.skin, scatter);
  if (scene.environment != 0) {
    colour += skin * s.colour * KEY_TINT * l.key_colour * (0.52 * day);
  } else {
    float reflected = 1.0 - smoothstep(-0.65, 0.12, edge);
    vec3 fill = l.fill_colour * REFLECTED_TINT;
    colour += skin * s.colour * (fill * reflected + KEY_TINT * l.key_colour * day);
  }

  float along = highlight_angle(s, l);
  vec3 shine = surface_shine(s, l, along);
  if (masked) shine = mix(shine, skin_shine(s, l, along), skin);
  float open = opened();
  if (material.fabric != 0) colour = fabric_light(s, l, day, masked ? facts.skin : 0.0, colour, open);
  if (material.source_ball.w > 0.0) colour += local_spill(s);
  return colour + shine * facts.shine * day * open;
}`,
} as const;
