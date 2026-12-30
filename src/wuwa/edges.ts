/** Response to Scena's visible-depth queries. Width and reach are in CSS pixels. */
export const edges = `
// The rim has a light of its own, over the key's side and always thirty degrees up.
vec3 rim_direction(Light l) {
  vec3 level = l.key - l.up * dot(l.key, l.up);
  return normalize(level * (0.866 * inversesqrt(max(dot(level, level), 1e-6))) + l.up * 0.5);
}

// How far the surface sits inside a silhouette's edge, from none to full.
float rim_edge(Surface s, vec3 toward) {
  vec3 n = facts.form_normal;
  float slope = 1.0 - clamp(dot(n, s.toward), 0.0, 1.0) / 0.8;
  if (scene.rim_strength <= 0.0 || slope <= 0.0) return 0.0;
  // The game measures the reach across a wide screen, so upper and lower edges come out thinner:
  // half the reach, on a screen nine sixteenths as tall.
  vec2 way = n.xy * inversesqrt(max(dot(n.xy, n.xy), 1e-8));
  float width = scene.rim_width * slope * length(way * vec2(1.0, 0.28));
  // A key behind the character doubles it.
  width *= (0.75 + 0.25 * dot(n, toward)) * (1.0 + smoothstep(0.5, 1.0, -dot(s.toward, toward)));
  // Under a pixel, the depth query takes a curved surface for an edge.
  return width <= 1.0 ? 0.0 : silhouette(n, width) * smoothstep(1.0, 2.0, width);
}

vec3 rim_light(Surface s, Light l, float day) {
  vec3 toward = rim_direction(l);
  float edge = rim_edge(s, toward);
  if (edge <= 0.0) return vec3(0.0);
  vec3 n = facts.form_normal, between = s.toward + toward;
  float side = smoothstep(-0.2, 0.0, dot(n, toward));
  float along = clamp(dot(n, between) * inversesqrt(max(dot(between, between), 1e-6)), 0.0, 1.0);
  float falloff = 1.0 - 0.8 * along * along;
  // A soft highlight worth a fifth of a lobe, 0.2 / pi, which shade removes.
  float glint = 0.0637 * day / (falloff * falloff);
  float strength = (1.0 - dot(s.toward, toward)) * mix(0.08, 0.4, side) + 1.5 * side * glint;
  strength *= 0.5 + 0.5 * day;
  return scene.rim_colour * (1.0 + s.colour) * (scene.rim_strength * strength * edge);
}

// Hair takes the shadow's tint at its edge, over its highlights too, where everything else is lit.
vec3 rim_shade(Surface s, Light l) {
  return mix(vec3(1.0), scene.shadow, rim_edge(s, rim_direction(l)));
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
