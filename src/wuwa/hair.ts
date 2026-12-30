/** Only the front hair can reveal a marked detail. Fade toward profile. */
export const hairSurface = `
  facts.hair = 1.0;
  facts.painted = lit.r;
  facts.held = lit.g;
  if (dot(material.head_forward, material.head_forward) > 0.0) {
    vec3 forward = head_way(material.head_forward);
    float face_on = smoothstep(0.38, 0.84, dot(forward, s.toward));
    float exposure = detail_behind(18.0);
    s.opacity *= 1.0 - 0.60 * face_on * exposure;
  }`;

/** Two flat tones and the highlights painted in the sheet. It has no gloss of its own. */
export const hairShade = `
// The widest half of its shadow edge, in N dot L.
const float HAIR_EDGE = 0.1;
// How far a fully painted lock moves that edge.
const float HAIR_HELD = 0.4;
// What a full highlight adds to the colour, before light.
const float HAIR_LIGHT = 0.1;

vec3 shade(Surface s, Light l) {
  float ndl = dot(s.normal, l.key);
  // A contact traced across folded locks can cover a whole painted band.
  float contact = contact_at(l) * (has_light ? 0.25 : 1.0);
  float width = min(scene.softness, HAIR_EDGE);
  float held = HAIR_HELD * smoothstep(0.2, 1.0, facts.held);
  float day = smoothstep(-width, width, ndl - scene.terminator + held) * (1.0 - max(shadow_at(ndl), contact));

  // The painted highlight closes in as the surface turns away. Weak paint goes first.
  float facing = clamp(dot(facts.form_normal, s.toward), 0.0, 1.0);
  vec3 colour = s.colour + HAIR_LIGHT * max(facts.painted + facing - 1.0, 0.0);
  float open = 1.0 - min(0.68, closed() * scene.diffuse_occlusion);
  vec3 around = light_around(l, facts.form_normal), key = character_key(l);
  // In the key it takes the light of cloth half turned to it, so that both have the same white.
  vec3 bright = scene.environment != 0 ? around * 0.6 + key * 0.57 : around * 0.9 + key * 0.66;
  vec3 light = mix(shaded_light(around, key, material.hair_scattering), bright, day);
  return colour * light * open + rim_light(s, l, day) * (open * open) + room_light(s);
}`;
