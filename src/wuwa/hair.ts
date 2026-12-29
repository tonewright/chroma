/** Only the front hair can reveal a marked detail. Fade toward profile. */
export const hairSurface = `
  facts.hair = 1.0;
  facts.painted = lit.r;
  if (dot(material.head_forward, material.head_forward) > 0.0) {
    vec3 forward = normalize(to_eye_direction(material.head_forward));
    float face_on = smoothstep(0.38, 0.84, dot(forward, s.toward));
    s.opacity *= 1.0 - 0.52 * face_on * detail_behind(18.0);
  }`;

/** Two shifted strand lobes plus the sharp accents painted in the highlight sheet. */
export const hairShade = `
float strand_band(vec3 along, vec3 halfway, float tightness) {
  float d = dot(along, halfway);
  vec2 slope = vec2(dFdx(d), dFdy(d));
  float variance = dot(slope, slope) / 12.0;
  float broadening = 1.0 + tightness * variance;
  return pow(max(1.0 - d * d, 0.0), 0.5 * tightness / broadening) * inversesqrt(broadening);
}

vec3 shade(Surface s, Light l) {
  float ndl = dot(s.normal, l.key);
  // A contact traced across folded locks can cover a whole painted band.
  // Keep the cast shadow and soften the local contact on mapped hair.
  float contact = contact_at(l) * (has_light ? 0.25 : 1.0);
  float day = terminated(ndl) * (1.0 - max(shadow_at(ndl), contact));
  vec3 lit = toon(s, l, ndl, day, facts.skin, scatter_band(ndl, facts.skin));
  if (!has_light) return lit + smooth_shine(s, l, day);

  vec3 along = cross(s.normal, s.tangent.xyz);
  float length2 = dot(along, along);
  vec3 strand = along * inversesqrt(max(length2, 1e-8)) * (s.tangent.w < 0.0 ? -1.0 : 1.0);
  vec3 h = l.key + s.toward;
  float span = dot(h, h);
  vec3 halfway = h * inversesqrt(max(span, 1e-8));
  float first = strand_band(normalize(strand + s.normal * 0.19), halfway, 72.0);
  float second = strand_band(normalize(strand - s.normal * 0.30), halfway, 24.0);
  float valid = smoothstep(0.0, 0.001, length2) * smoothstep(0.0, 0.01, span);
  vec3 lobes = (vec3(first) + s.colour * second * 0.62) * (facts.zone * valid);
  vec3 tint = mix(vec3(1.0), s.colour, 0.31);
  // A wider band follows the unperturbed lock under the fine strand response.
  vec3 direction = strand + facts.form_normal * 0.10;
  float sweep = strand_band(direction * inversesqrt(max(dot(direction, direction), 1e-8)), halfway, 14.0);
  float sheen = facts.zone * valid * sweep;
  float ribbon = facts.painted * (0.50 + 0.88 * valid * sweep) + 0.48 * sheen;
  // Keep the broad reflection in the lock's colour. Let just the narrow
  // highlight and the painted accents approach the colour of the key.
  vec3 fibre = sqrt(max(s.colour, vec3(0.0)));
  vec3 shine = l.key_colour * (tint * (lobes * 2.10 + ribbon * 1.28) + fibre * sheen * 2.6);
  // Broad sky reflection stays visible when the narrow key lobe leaves the strand.
  float skyward = 0.5 + 0.5 * dot(s.normal, l.up);
  float horizon = 1.0 - abs(dot(strand, l.up));
  vec3 sky = l.sky * tint * (0.34 * facts.painted + facts.zone * horizon * smoothstep(0.0, 0.001, length2));
  float grazing = 1.0 - clamp(dot(facts.form_normal, s.toward), 0.0, 1.0);
  float transmission = smoothstep(-0.15, 0.78, -dot(l.key, s.toward));
  vec3 through = l.key_colour * fibre * (grazing * transmission * (0.10 + 1.65 * facts.zone));
  return lit + (shine * day + sky * skyward + through) * opened();
}`;
