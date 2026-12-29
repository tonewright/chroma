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

  shade: `
// Estimated skin response in linear light. The rooms supply the main shadow threshold and softness.
const float FORM_WEIGHT = 0.58;
const float FALLBACK_SMOOTHNESS = 0.55;
const vec3 SCATTER_TINT = vec3(1.95, 0.64, 0.49);
const vec3 REFLECTED_TINT = vec3(0.13, 0.06, 0.16);
const vec3 KEY_TINT = vec3(0.27, 0.18, 0.16);

// Green steers the balance between the cel band and a softer transition.
float skin_day(float distance_to_edge, float band, float weight) {
  float roll = smoothstep(-0.45, 0.65, distance_to_edge);
  return mix(band, roll, mix(0.18, 0.46, weight));
}

vec3 skin_scatter(Light l, float distance_to_edge, float width, float day) {
  vec3 colour = material.skin_control.x > 0.0
      ? mix(material.scattering, material.skin_scattering, facts.skin)
      : mix(SUBSURFACE, SKIN_SUBSURFACE, facts.skin);
  float falloff = max(0.34, width * 1.5);
  float band = 1.0 - smoothstep(0.0, falloff, abs(distance_to_edge + 0.06));
  return colour * l.key_colour * SCATTER_TINT * band * (1.0 - 0.75 * day);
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
  float visibility = visibility_at(l, ndl);
  bool masked = (has_light && material.family == 0) || material.skin_control.x > 0.0;
  float skin = masked ? facts.skin * (1.0 - facts.metal) : 0.0;
  // Keep the band stable under fine normal detail while the highlights follow it.
  float diffuse = mix(ndl, dot(facts.form_normal, l.key), FORM_WEIGHT * skin);
  float edge = diffuse - scene.terminator;
  float width = max(max(scene.softness, 0.5 * fwidth(diffuse)), 1e-5);
  float ramp = smoothstep(-width, width, edge);
  float lit = skin_day(edge, ramp, facts.ramp);
  float day = mix(ramp, lit, skin) * mix(LIT_FALL, 1.0, clamp(diffuse, 0.0, 1.0)) * visibility;

  float shoulder = 1.0 - smoothstep(0.0, max(0.32, width), abs(edge));
  vec3 fallback = mix(SUBSURFACE, SKIN_SUBSURFACE, facts.skin) * shoulder * (1.0 - 0.65 * ramp);
  vec3 scatter = (masked ? skin_scatter(l, edge, width, lit) : fallback) * visibility;
  vec3 colour = toon(s, l, diffuse, day, facts.skin, scatter);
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
  return colour + shine * facts.shine * day * opened();
}`,
} as const;
