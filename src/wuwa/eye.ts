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
  float lower = smoothstep(0.46, 0.84, s.uv.y);
  vec3 fill = mix(l.ground, l.sky, 0.72);
  colour *= 0.77 + 0.38 * centre;
  colour += s.colour * (fill + l.key_colour * day) * (0.28 + lower * 0.88);

  // Shift only the key reflection. Keep painted accents and the pupil on the authored UVs.
  float facing = smoothstep(-0.15, 0.85, ndl);
  float grazing = 1.0 - clamp(dot(iris, s.toward), 0.0, 1.0);
  vec3 direct = l.key_colour * facing * visible;
  vec2 spot = s.uv - vec2(0.5, 0.5) - vec2(0.21, -0.052) * l.key.xy;
  float radius = length(spot);
  float aa = max(fwidth(radius), 0.006);
  float glint = 1.0 - smoothstep(0.042 - aa, 0.042 + aa, radius);
  float sheen = detail.r * (0.4 + grazing) + 0.068 * detail.b;
  // An occluded key removes the moving glint. The painted reflection
  // still sees the sky, including beneath the fringe.
  vec3 reflected = (fill + direct) * sheen + direct * (3.4 * glint);
  reflected += l.sky * detail.b * 0.32;
  return colour + reflected * mix(0.58, 1.0, opened());
}`;
