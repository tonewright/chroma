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
  float day = terminated(ndl) * visibility_at(l, ndl);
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
  vec3 shine = l.key_colour * tint * (lobes * 1.4 + facts.painted * 0.54);
  return lit + shine * day * opened();
}`;
