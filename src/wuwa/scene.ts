/** What a room sets for every material of a frame. */
export const scene = {
  environment: "int", clamped: "int", rim_width: "float", contact_reach: "float", contact_strength: "float", diffuse_occlusion: "float",
  shadow: "vec3", shadow_warm: "vec3", bounce_warm: "vec3", rim_colour: "vec3", rim_strength: "float",
  round: "float", terminator: "float", softness: "float", deep: "float", deep_softness: "float", deep_depth: "float",
} as const;
