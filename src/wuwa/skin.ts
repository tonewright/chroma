/** What shaded skin returns of the key, unless the part states its own. */
export const SKIN_RETURN = "vec3(0.75, 0.66, 0.61)";

/** Bodies and faces share the tones of skin. */
export const skinTone = `
// The game tints skin and mixes 22% of a gradient into it, pink in light and red in shade.
// These are the products for a pale skin, as factors of the base colour. The shade is then fitted
// to captures of the game: they are redder, with blue level with green.
const vec3 SKIN_LIGHT = vec3(1.0, 0.90, 0.86);
const vec3 SKIN_SHADE = vec3(1.0, 0.79, 0.84);
// Shaded skin takes more of the light around it than hair does. In Daylight it keeps about
// 55% of its lit red. A night capture shows about half, and a formula fitted to noon gives 80%.
const float SKIN_OPEN = 1.55;
// The widest half of its shadow edge, in N dot L.
const float SKIN_EDGE = 0.2;

float edge_softness() { return mix(scene.softness, min(scene.softness, SKIN_EDGE), facts.flesh); }

// Where the tint is 0 the same light falls on a neutral surface.
vec3 skin_tone(Surface s, Light l, vec3 form, float day, float tint) {
  vec3 returned = mix(vec3(0.7), facts.returned, tint);
  vec3 key = character_key(l);
  vec3 around = light_around(l, form) * mix(1.0, SKIN_OPEN, tint);
  vec3 shade = mix(vec3(0.9), SKIN_SHADE, tint) * shaded_light(around, key, returned);
  return s.colour * mix(shade, mix(vec3(0.93), SKIN_LIGHT, tint) * key, day);
}
`;
