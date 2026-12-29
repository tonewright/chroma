/** Response to Scena's visible-depth queries. Width and reach are in CSS pixels. */
export const edges = `
vec3 edge_light(Surface s, Light l, float day, float open) {
  vec3 n = facts.form_normal;
  float grazing = 1.0 - clamp(dot(n, s.toward), 0.0, 1.0);
  float exposed = 0.0;
  if (scene.rim_strength > 0.0 && grazing > 0.02) {
    exposed = silhouette(n, scene.rim_width) * smoothstep(0.02, 0.06, grazing);
  }
  float facing = smoothstep(-0.15, 0.55, dot(n.xy, l.back.xy));
  float band = smoothstep(0.0, 0.9, exposed) * (0.25 + 0.75 * facing);
  vec3 tint = scene.rim_colour * mix(vec3(1.0), s.colour, 0.38);
  vec3 rim = tint * (pow(grazing, 5.0) * 0.45 + band * 4.1) * scene.rim_strength;
  vec3 back = l.back_colour * s.colour * max(dot(n, l.back), 0.0) * scene.back_strength;
  return open * (rim * l.back_colour * (1.0 - 0.55 * day) + back * grazing * grazing);
}

float contact_at(Light l) {
  if (scene.contact_strength <= 0.0) return 0.0;
  return contact_shadow(l.key, scene.contact_reach) * scene.contact_strength;
}

float shadow_at(float ndl) {
  return (1.0 - reaches(ndl)) * SHADOW_DEPTH;
}

float visibility_at(Light l, float ndl) {
  return 1.0 - max(shadow_at(ndl), contact_at(l));
}
`;

/** Local colour keeps a dark stroke on hair and a warmer one on skin. */
export const stroke = `
vec3 outline(Surface s, vec3 line) {
  vec3 pigment = s.colour * mix(vec3(0.055, 0.045, 0.095), vec3(0.19, 0.066, 0.085), facts.skin);
  // Limit contrast changes where a narrow strand crosses several texels.
  float variation = length(fwidth(s.colour));
  float stable = smoothstep(0.08, 0.42, variation) * facts.hair;
  return mix(line, pigment, 0.82 - 0.46 * stable);
}`;
