/** What shaded skin returns of the key, unless the part states its own. */
export const SKIN_RETURN = "vec3(0.75, 0.66, 0.61)";

/** Skin has two flat tones, one in the key and one out of it. Bodies and faces share them. */
export const skinTone = `
// The game tints skin and mixes 22% of a gradient into it, pink in light and SKIN_RED in shade.
// These are the products for a pale skin, as factors of the base colour.
const vec3 SKIN_LIGHT = vec3(1.0, 0.90, 0.86);
const vec3 SKIN_SHADE = vec3(1.0, 0.83, 0.78);
const vec3 SKIN_RED = vec3(0.87, 0.16, 0.12);
// The widest half of its shadow edge, in N dot L.
const float SKIN_EDGE = 0.2;

float edge_softness() { return mix(scene.softness, min(scene.softness, SKIN_EDGE), facts.flesh); }

// Where the tint is 0 the same light falls on a neutral surface.
vec3 skin_tone(Surface s, Light l, vec3 form, float day, float tint) {
  vec3 around = mix(l.ground, l.sky, 0.5 * dot(form, l.up) + 0.5);
  // A little fill keeps the open side from closing up.
  around += l.fill_colour * (0.12 * max(dot(form, l.fill), 0.0));
  // The game lights characters more neutrally than the place around them.
  vec3 key = mix(l.key_colour, vec3(dot(l.key_colour, vec3(0.21, 0.72, 0.07))), 0.5);
  // This keeps skin as bright as the cloth beside it, which adds sky and fill to the key.
  key *= 1.16;
  // In shade it returns 70% of the light around it and 15% of its own light, reddened by the gradient.
  vec3 returned = mix(vec3(0.7), mix(facts.returned, SKIN_RED, 0.45), tint);
  vec3 shade = mix(vec3(0.9), SKIN_SHADE, tint) * (around * 0.7 + returned * key * 0.15);
  return s.colour * mix(shade, mix(vec3(0.93), SKIN_LIGHT, tint) * key, day);
}
`;
