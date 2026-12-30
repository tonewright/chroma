/** What a room sets for every material of a frame. `clamped` is 1 in a room without a tone curve or bloom, else 0. */
export const scene = {
  environment: "int", clamped: "int", rim_width: "float", contact_reach: "float", contact_strength: "float", diffuse_occlusion: "float",
  shadow: "vec3", shadow_warm: "vec3", bounce_warm: "vec3", rim_colour: "vec3", rim_strength: "float",
  round: "float", terminator: "float", softness: "float", deep: "float", deep_softness: "float", deep_depth: "float",
} as const;

/** For materials brighter than white, in a clamped room. */
export const keepHue = `
// Clamping each channel turns a bright blue to cyan. Keep the hue and pale it towards white,
// at about the rate the filmic curve does.
vec3 keep_hue(vec3 c) {
  float peak = max(c.r, max(c.g, c.b));
  if (scene.clamped == 0 || peak <= 1.0) return c;
  return mix(vec3(1.0), c / peak, 1.0 / (1.0 + 0.17 * (peak - 1.0)));
}
`;
