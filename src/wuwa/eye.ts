/** Iris shading for an explicitly bound linear detail map. */
export const eyeShade = `
vec3 shade(Surface s, Light l) {
  vec3 iris = rounded_normal(s);
  float ndl = dot(iris, l.key);
  float visible = visibility_at(l, ndl);
  float day = terminated(ndl) * visible;
  vec3 colour = toon(s, l, ndl, day, 0.0, vec3(0.0));
  if (!has_eye_detail) return colour;

  vec3 detail = texture(eye_detail, s.uv).rgb;
  float centre = 1.0 - detail.g;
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
  // Transmit light through the lower iris. Reduce the direct response
  // of the pupil and keep bright painted arcs below the glint.
  float pupil = (1.0 - smoothstep(0.0, 0.34, detail.g)) * (1.0 - lower);
  colour *= 1.0 - pupil * 0.80;
  colour *= 1.0 - 0.38 * lower * smoothstep(0.28, 0.84, luminance);
  vec3 sky = l.sky + l.fill_colour * 0.38;
  vec3 bounce = mix(l.ground, vec3(dot(sky, vec3(0.2126, 0.7152, 0.0722))), 0.50);
  colour += (pigment * sky + s.colour * bounce) * (2.65 * arc);
  colour += sky * pupil * smoothstep(0.01, 0.32, peak) * 0.12;
  colour += s.colour * l.ground * arc;

  // Shift only the key reflection. Keep painted accents and the pupil on the authored UVs.
  float facing = smoothstep(-0.15, 0.85, ndl);
  float grazing = 1.0 - clamp(dot(iris, s.toward), 0.0, 1.0);
  vec3 direct = l.key_colour * facing * visible;
  vec2 spot = s.uv - vec2(0.5, 0.5) - vec2(0.21, -0.052) * l.key.xy;
  float radius2 = dot(spot, spot);
  vec2 du = dFdx(spot), dv = dFdy(spot);
  float variance = (dot(du, du) + dot(dv, dv)) / 12.0;
  // Convolve a small round reflection with the pixel footprint.
  const float size2 = 0.0012;
  float footprint = size2 + 0.693147 * variance;
  float glint = exp2(-radius2 / footprint) * (size2 / footprint);
  float sheen = detail.r * (0.12 + grazing) + 0.04 * detail.b;
  // An occluded key removes the moving glint. The painted reflection
  // still sees the sky, including beneath the fringe.
  vec3 tint = mix(vec3(1.0), s.colour, smoothstep(0.35, 0.67, s.uv.y));
  vec3 reflected = (fill + direct) * sheen * tint + direct * (1.65 * glint);
  reflected += l.sky * detail.b * (0.47 - 0.30 * lower);
  return colour + reflected * mix(0.58, 1.0, opened());
}`;
