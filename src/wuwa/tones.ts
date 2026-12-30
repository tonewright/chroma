/** Skin and hair have two flat tones, one in the key and one out of it. This is the light they share. */
export const flatTones = `
vec3 light_around(Light l, vec3 form) {
  // A little fill keeps the open side from closing up.
  return mix(l.ground, l.sky, 0.5 * dot(form, l.up) + 0.5) + l.fill_colour * (0.12 * max(dot(form, l.fill), 0.0));
}

// The game lights characters more neutrally than the place around them.
vec3 character_key(Light l) {
  // This keeps skin as bright as the cloth beside it, which adds sky and fill to the key.
  return 1.16 * mix(l.key_colour, vec3(dot(l.key_colour, vec3(0.21, 0.72, 0.07))), 0.5);
}

// Out of the key, a surface returns 70% of the light around it and 15% of the key.
vec3 shaded_light(vec3 around, vec3 key, vec3 returned) {
  return around * 0.7 + returned * key * 0.15;
}
`;

/** For materials brighter than white, in a room without a tone curve. */
export const keepHue = `
// Clamping each channel turns a bright blue to cyan. Keep the hue and pale it towards white,
// at about the rate the filmic curve does.
vec3 keep_hue(vec3 c) {
  float peak = max(c.r, max(c.g, c.b));
  if (scene.clamped == 0 || peak <= 1.0) return c;
  return mix(vec3(1.0), c / peak, 1.0 / (1.0 + 0.17 * (peak - 1.0)));
}
`;
