/** What shaded skin returns of the key, unless the part states its own. */
export const SKIN_RETURN = "vec3(0.75, 0.66, 0.61)";

/** Bodies and faces share the tones of skin. */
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
  // The gradient reddens what shaded skin returns.
  vec3 returned = mix(vec3(0.7), mix(facts.returned, SKIN_RED, 0.45), tint);
  vec3 key = character_key(l);
  vec3 shade = mix(vec3(0.9), SKIN_SHADE, tint) * shaded_light(light_around(l, form), key, returned);
  return s.colour * mix(shade, mix(vec3(0.93), SKIN_LIGHT, tint) * key, day);
}
`;
