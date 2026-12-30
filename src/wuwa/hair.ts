/** Only the front hair can reveal a marked detail. Fade toward profile. */
export const hairSurface = `
  facts.hair = 1.0;
  facts.flesh = 0.0;
  facts.painted = lit.r;
  if (dot(material.head_forward, material.head_forward) > 0.0) {
    vec3 forward = head_way(material.head_forward);
    float face_on = smoothstep(0.38, 0.84, dot(forward, s.toward));
    float exposure = detail_behind(18.0);
    s.opacity *= 1.0 - 0.60 * face_on * exposure;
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

vec3 strands(Surface s, Light l) {
  float ndl = dot(s.normal, l.key);
  // A contact traced across folded locks can cover a whole painted band.
  // Keep the cast shadow and soften the local contact on mapped hair.
  float contact = contact_at(l) * (has_light ? 0.25 : 1.0);
  float shadow = shadow_at(ndl);
  float day = terminated(ndl) * (1.0 - max(shadow, contact));
  vec3 lit = toon(s, l, ndl, day, facts.skin, scatter_band(ndl, facts.skin));
  if (!has_light) return lit + smooth_shine(s, l, day);

  vec3 along = cross(s.normal, s.tangent.xyz);
  float length2 = dot(along, along);
  vec3 strand = along * inversesqrt(max(length2, 1e-10)) * (s.tangent.w < 0.0 ? -1.0 : 1.0);
  vec3 h = l.key + s.toward;
  float span = dot(h, h);
  vec3 halfway = h * inversesqrt(max(span, 1e-8));
  float first = strand_band(normalize(strand + s.normal * 0.19), halfway, 72.0);
  float second = strand_band(normalize(strand - s.normal * 0.30), halfway, 24.0);
  // Fade when the tangent approaches the normal, independent of placement scale.
  float sin2 = length2 / max(dot(s.tangent.xyz, s.tangent.xyz), 1e-10);
  float confidence = smoothstep(0.0, 0.001, sin2);
  float valid = confidence * smoothstep(0.0, 0.01, span);
  // Approximate a longer path through the dye by filtering twice.
  // Normalise by the strongest channel so pale locks retain their value.
  float peak = max(max(s.colour.r, s.colour.g), s.colour.b);
  vec3 dye = (s.colour + 0.06) / (peak + 0.06);
  vec3 filter_colour = dye * dye;
  vec3 tint = mix(vec3(1.0), dye, 0.64);
  // A wider band follows the unperturbed lock under the fine strand response.
  vec3 direction = strand + facts.form_normal * 0.10;
  float sweep = strand_band(direction * inversesqrt(max(dot(direction, direction), 1e-8)), halfway, 14.0);
  float sheen = facts.zone * valid * sweep;
  float accent = facts.painted * (0.50 + 0.88 * valid * sweep);
  // Only surface glints approach the key colour. The second lobe and
  // broad reflection travel through the pigmented fibres.
  float glint = first * facts.zone * valid;
  vec3 reflected = tint * (glint * 1.10 + accent * 1.28);
  vec3 fibre = dye * (second * facts.zone * valid * 1.25) + filter_colour * sheen * 3.10;
  // Carry the reflected sky into the band as the key travels across it.
  vec3 shine = l.key_colour * (reflected + fibre * (0.28 + 1.45 * l.sky));
  // Broad sky reflection stays visible when the narrow key lobe leaves the strand.
  float skyward = 0.5 + 0.5 * dot(s.normal, l.up);
  float horizon = 1.0 - abs(dot(strand, l.up));
  vec3 sky = l.sky * dye * (0.34 * facts.painted + facts.zone * horizon * confidence);
  sky += l.sky * filter_colour * (facts.zone * confidence * 1.80);
  float grazing = 1.0 - clamp(dot(facts.form_normal, s.toward), 0.0, 1.0);
  // Backlit locks scatter along their fibres. The broad term carries pigment
  // into shade while a narrower grazing term picks out the lit side.
  float rear = smoothstep(-0.34, 0.82, -dot(l.key, s.toward));
  float facing = smoothstep(-0.36, 0.58, dot(facts.form_normal.xy, l.key.xy));
  float wrap = mix(0.14, 1.0, facing);
  float across = mix(0.5, 1.0 - abs(dot(strand, l.key)), confidence);
  float body = (0.16 + 1.24 * facts.zone + 0.24 * facts.painted) * across;
  float edge = grazing * (0.26 + 2.15 * facts.zone);
  vec3 pigment = s.colour * s.colour;
  vec3 through = l.key_colour * rear * wrap * (1.0 - shadow)
               * (pigment * body * 2.45 + s.colour * edge * 1.65);

  // The sky can reach shaded locks between strands. Limit the return
  // by the light the fibre admits and the local ambient occlusion.
  vec3 admitted = l.sky * s.colour;
  float energy = clamp(dot(admitted, vec3(0.5)), 0.0, 1.0);
  // Across a bright, upward-facing band the sky supplies more of the
  // transmitted colour than it does at the root of a shaded strand.
  float band = clamp(day * (sweep * valid + facts.painted), 0.0, 1.0);
  lit *= mix(vec3(1.0), clamp(1.7 * l.sky, 0.5, 1.3), band);
  // Two passes through the fibre favour wavelengths shared by the sky
  // and the dye. Keep this broad return off the dark roots and backlight.
  float sky_peak = max(l.sky.r, max(l.sky.g, l.sky.b));
  vec3 skylight = l.sky / max(0.001, sky_peak);
  vec3 transmission = dye * skylight;
  float crown = skyward * smoothstep(0.10, 0.70, peak) * day;
  float sky_weight = smoothstep(0.0, 0.48, sky_peak);
  vec3 tint_weight = mix(vec3(1.0), transmission, sky_weight * min(crown * 1.45, 0.88));
  shine *= tint_weight;
  lit *= tint_weight;
  // Increase saturation only where sky and dye share a strong channel.
  // A cool sky should leave warm highlights near their painted colour.
  vec3 path = smoothstep(vec3(0.26), vec3(0.64), transmission);
  float overlap = max(transmission.r, max(transmission.g, transmission.b));
  float exposed = sky_weight * smoothstep(0.06, 0.44, crown) * smoothstep(0.58, 0.96, overlap);
  vec3 selective = mix(vec3(1.0), path, exposed * 0.62);
  lit *= selective;
  shine *= selective;

  // Combine sky paths before applying the light. The crown and the exposed
  // band reinforce the hue of pigmented fibres in direct light.
  vec3 gain = filter_colour * (0.26 + 1.85 * skyward) * energy;
  gain += vec3((facts.painted + sheen) * 0.84 + (skyward + 0.5) * band);
  gain += transmission * (4.8 * crown) + path * (2.1 * exposed);

  // The weakest channel of the twice-filtered dye measures how much all
  // paths share. Roll off the whole RGB triplet together to preserve hue.
  // For neutral dye the strongest gain becomes g / (1 + g), even on white.
  float overlap_rgb = min(filter_colour.r, min(filter_colour.g, filter_colour.b));
  float strongest = max(gain.r, max(gain.g, gain.b));
  vec3 scattered = admitted * material.hair_scattering * gain / (1.0 + overlap_rgb * strongest);
  lit *= mix(vec3(1.0), filter_colour, energy * 0.78);
  float open = opened();
  return lit + scattered * sqrt(open) + (shine * day + sky * skyward + through) * open;
}

vec3 shade(Surface s, Light l) { return strands(s, l) * rim_shade(s, l); }`;
