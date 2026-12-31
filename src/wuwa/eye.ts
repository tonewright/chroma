/** Iris shading for an explicitly bound linear detail map. */
export const eyeShade = `
vec3 shade(Surface s, Light l) {
  vec3 iris = rounded_normal(s, scene.round);
  float ndl = dot(iris, l.key);
  float visible = visibility_at(l, ndl);
  float day = terminated(ndl) * visible;
  vec3 colour = toon(s, l, ndl, day, 0.0, vec3(0.0));
  if (!has_eye_detail) return colour;

  vec3 detail = texture(eye_detail, s.uv).rgb;
  // A map for two irises has a pupil a side. Its reflections stay where one centred iris has them.
  if (has_irises) detail.g = texture(eye_detail, s.uv2).g;
  float centre = 1.0 - detail.g;
  vec2 offset = s.uv - vec2(0.5);
  float radius = length(offset);
  // Radii use the full iris UV span. Keep a minimum feather even in close-ups.
  const float pupil_feather = 0.012;
  float width = max(fwidth(radius), pupil_feather);
  // Recess the pupil below the corneal reflection. The green channel
  // alone also includes the inner iris, so confine absorption radially.
  float pupil = (1.0 - smoothstep(0.065 - width, 0.135 + width, radius)) * centre;
  float ring = smoothstep(0.08, 0.22, radius) * (1.0 - smoothstep(0.32, 0.45, radius));
  float lower = smoothstep(0.43, 0.73, s.uv.y);
  vec3 fill = mix(l.ground, l.sky, 0.72);
  colour *= 0.62 + 0.46 * centre;
  colour += s.colour * (fill + l.key_colour * day) * (0.22 + lower * 0.74);

  // The lower iris catches sky even when the lid blocks the key. Tint
  // this return with the iris pigment so the dark pupil stays legible.
  float arc = lower * (0.16 + 0.84 * detail.r) * smoothstep(0.0, 0.38, centre);
  // Use the peak to keep dim irises luminous without lifting a black pupil.
  float peak = max(max(s.colour.r, s.colour.g), s.colour.b);
  vec3 pigment = s.colour * s.colour / max(peak, 0.12);
  float luminance = dot(s.colour, vec3(0.2126, 0.7152, 0.0722));
  // The upper lid shades the iris. The concave lower band gathers
  // more light opposite the key, under the moving surface glint.
  float lid = smoothstep(0.17, 0.53, s.uv.y);
  colour *= mix(0.42, 1.0, lid);
  colour *= 1.0 - 0.38 * lower * smoothstep(0.28, 0.84, luminance);
  float opposite = clamp(0.5 - dot(offset, vec2(l.key.x, -l.key.y)), 0.0, 1.0);
  arc *= ring * (1.0 + 0.55 * opposite * day);
  vec3 sky = l.sky + l.fill_colour * 0.38;
  vec3 bounce = mix(l.ground, vec3(dot(sky, vec3(0.2126, 0.7152, 0.0722))), 0.50);
  colour += (pigment * sky + s.colour * bounce) * (2.65 * arc);
  colour += s.colour * l.ground * arc;
  colour *= 1.0 - 0.91 * pupil;

  // Shift only the key reflection. Keep painted accents and the pupil on the authored UVs.
  float facing = smoothstep(-0.15, 0.85, ndl);
  float grazing = 1.0 - clamp(dot(iris, s.toward), 0.0, 1.0);
  vec3 direct = l.key_colour * facing * visible;
  vec2 spot = offset - vec2(0.21, -0.052) * l.key.xy;
  float radius2 = dot(spot, spot);
  vec2 du = dFdx(spot), dv = dFdy(spot);
  // A uniform pixel has variance 1/12 along each axis.
  float variance = (dot(du, du) + dot(dv, dv)) / 12.0;
  // Convolve a small round reflection with the pixel footprint.
  const float half_light_radius2 = 0.0012; // Squared UV radius at half intensity.
  const float ln2 = 0.693147;
  float footprint = half_light_radius2 + ln2 * variance;
  float glint = exp2(-radius2 / footprint) * (half_light_radius2 / footprint);
  float sheen = detail.r * (0.12 + grazing) * ring + 0.04 * detail.b;
  // An occluded key removes the moving glint. The painted reflection
  // still sees the sky, including beneath the fringe.
  vec3 tint = mix(vec3(1.0), s.colour, smoothstep(0.35, 0.67, s.uv.y));
  vec3 reflected = (fill + direct) * sheen * tint + direct * (1.65 * glint);
  reflected += l.sky * detail.b * (0.47 - 0.30 * lower);
  return keep_hue(colour + reflected * mix(0.58, 1.0, opened()));
}`;
