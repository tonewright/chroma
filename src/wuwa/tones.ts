/** Skin and hair have two flat tones, one in the key and one out of it. This is the light they share. */
export const flatTones = `
vec3 light_around(Light l, vec3 form) {
  // A little fill keeps the open side from closing up.
  return mix(l.ground, l.sky, 0.5 * dot(form, l.up) + 0.5) + l.fill_colour * (0.12 * max(dot(form, l.fill), 0.0));
}

// The game lights characters more neutrally than the place around them.
vec3 character_key(Light l) {
  // This makes up for the sky and fill that cloth adds to the key.
  return 1.16 * mix(l.key_colour, vec3(dot(l.key_colour, vec3(0.21, 0.72, 0.07))), 0.5);
}

// Out of the key, a surface returns 70% of the light around it and 15% of the key. Skin scales the first.
vec3 shaded_light(vec3 around, vec3 key, vec3 returned) {
  return around * 0.7 + returned * key * 0.15;
}
`;
