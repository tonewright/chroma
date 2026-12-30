import { shading } from "@tonewright/scena";
import { INK, OUTLINE, PARTS, RAMP, shared } from "./ramp.js";
import { SLOTS } from "./slots.js";

const SKIN = `
// A share of skin read from the hue, where the material does not state its slot.
float estimated_skin(vec3 c) {
  float peak = max(c.r, max(c.g, c.b));
  float warm = (c.r - c.b) / max(peak, 1e-3);
  return smoothstep(0.10, 0.22, warm) * (1.0 - smoothstep(0.55, 0.75, warm)) * smoothstep(0.35, 0.6, peak) * step(c.b, c.g);
}
`;

// Every reflection is sampled with stated gradients, as its slot can change within a pixel quad.
const MATCAP = `
vec4 cap_from(int sheet, vec2 at, vec2 dx, vec2 dy) {
  if (sheet == 0) return textureGrad(cap0, at, dx, dy);
  if (sheet == 1) return textureGrad(cap1, at, dx, dy);
  if (sheet == 2) return textureGrad(cap2, at, dx, dy);
  if (sheet == 3) return textureGrad(cap3, at, dx, dy);
  return textureGrad(cap4, at, dx, dy);
}

vec3 reflected_in(vec3 c, Surface s) {
  // UVs run down the image and the sphere is painted upright.
  vec2 seen = s.normal.xy * 0.5 + 0.5, uv = vec2(s.uv.x, 1.0 - s.uv.y);
  vec2 seen_dx = dFdx(seen), seen_dy = dFdy(seen), uv_dx = dFdx(uv), uv_dy = dFdy(uv);
  int sheet = material.cap_sheet[slot];
  if (sheet < 0) return c;
  vec4 blend = material.cap_mix[slot];
  if (material.cap_refracts[slot] != 0) {
    vec4 shift = material.cap_shift[slot];
    float depth = blend.w * packed.r;
    seen = depth * seen + uv * shift.xy + shift.zw;
    seen_dx = depth * seen_dx + uv_dx * shift.xy;
    seen_dy = depth * seen_dy + uv_dy * shift.xy;
  }
  vec4 cap = cap_from(sheet, vec2(seen.x, 1.0 - seen.y), vec2(seen_dx.x, -seen_dx.y), vec2(seen_dy.x, -seen_dy.y));
  float mask = material.masked != 0 && has_areas ? packed.b : 1.0;
  // A mask shared with the glow holds the reflection up to 0.2.
  if (material.split != 0) mask = mask > 0.2 ? 0.0 : 5.0 * mask;
  float cover = clamped(mask * cap.a * blend.y);
  vec3 tinted = cap.rgb * material.cap_tint[slot];
  if (blend.z < 0.5) return mix(c, tinted * blend.x, cover);
  if (blend.z < 1.5) return c + tinted * blend.x * cover;
  vec3 over = mix(vec3(0.5), clamp((tinted - 0.5) * blend.x + tinted, 0.0, 1.0), cover);
  return mix(2.0 * c * over, 1.0 - 2.0 * (1.0 - c) * (1.0 - over), step(vec3(0.5), c));
}
`;

const HIGHLIGHT = `
// A highlight's range lifts every angle, so a wider one also reaches past the terminator.
float ranged(float cosine) { return clamped(0.75 * material.range[slot] * cosine + 0.25); }

vec3 highlight(Surface s, vec3 toward, float x, vec3 f0) {
  vec3 halfway = toward + s.toward;
  halfway *= inversesqrt(max(dot(halfway, halfway), 1e-8));
  float mask = facts.shine, shape = material.shaped[slot];
  float ndh = dot(s.normal, halfway), ldh = ranged(dot(toward, halfway));
  float spread = max(ldh * ldh, 0.1), spot = ranged(dot(s.normal, toward));
  if (shape > 0.0) {
    // The painted mask is a height, and the key uncovers more of it the more squarely it falls.
    float reach = clamped(1.5 * x - 0.5);
    mask = clamped((mask - 1.0 + reach * reach * clamped(ndh)) / shape);
    spot *= min(1.0 / (6.0 * spread), 1.0);
  } else {
    // A GGX lobe with the usual cheap visibility term. The small offset keeps a mirror finite.
    float rough = (1.0 - facts.smoothness) * (1.0 - facts.smoothness), wide = ranged(ndh);
    float falloff = wide * wide * (rough * rough - 1.0) + 1.00001;
    float lobe = rough * rough / (falloff * falloff * spread * (4.0 * rough + 2.0));
    // Raised and cut off, the lobe is one flat spot with a short edge.
    spot = clamped(0.1 * material.spot[slot] * spot * clamped(lobe - facts.smoothness) / max(rough, 1e-5));
  }
  return f0 * material.specular[slot] * (100.0 * material.gloss.z * mask * spot);
}
`;

const RIM = `
vec3 rim_at(Surface s, Light l, vec3 toward, vec3 light, vec3 diffuse, vec3 f0, float open) {
  if (scene.rim_strength <= 0.0) return vec3(0.0);
  float grazing = smoothstep(mix(0.5, 0.4, facts.skin), 0.7, 1.0 - dot(s.normal, s.toward));
  // Over skin the game fades the rim across eight pixels, against two and a half over cloth.
  float width = scene.rim_width * mix(1.0, 3.2, facts.skin);
  float height = dot(s.normal, l.up) * 0.5 + 0.5;
  height = smoothstep(0.2, 1.0, mix(height * height, height, facts.skin));
  // Cloth gathers its rim at the top. Skin gives some of it back there.
  height *= mix(0.5, 1.0, facts.skin) + mix(0.5, -0.7, facts.skin) * pow(height, 5.0);
  float behind = 0.6 - 0.4 * dot(s.toward, toward);
  float lit = (0.7 * dot(s.normal, toward) + 0.7) * open + 0.1;
  // Mostly the light's colour, with a trace of the surface's hue.
  vec3 hue = 0.1 * normalize(pow(max(diffuse, vec3(1e-4)), vec3(0.2)));
  vec3 rim = mix(hue, f0, facts.metal) * light * material.rim[slot];
  rim *= 48.0 * scene.rim_strength * height * behind * lit * grazing * silhouette(facts.form_normal, width);
  float sum = rim.r + rim.g + rim.b;
  // The game stores a rim in eight bits that reach 25.
  return min(rim * (1.0 + 0.05 * sum * sum) * mix(1.0, 0.5, facts.hair), vec3(25.0));
}
`;

/** Bodies, hair and what they wear. */
export const body = shading({
  name: "zzz.body",
  textures: ["normal", "light", "areas", "back", "cap0", "cap1", "cap2", "cap3", "cap4"],
  values: {
    ...shared.values, skin_slot: "int", line: `vec3[${SLOTS}]`, specular: `vec3[${SLOTS}]`, range: `float[${SLOTS}]`,
    spot: `float[${SLOTS}]`, shaped: `float[${SLOTS}]`, rim: `vec3[${SLOTS}]`, emission: `vec3[${SLOTS}]`,
    gloss: "vec3", masked: "int", split: "int", hair: "int", head_forward: "vec3", head_right: "vec3", fringe: "int",
    cap_sheet: `int[${SLOTS}]`, cap_tint: `vec3[${SLOTS}]`, cap_mix: `vec4[${SLOTS}]`,
    cap_refracts: `int[${SLOTS}]`, cap_shift: `vec4[${SLOTS}]`,
  },
  scene: shared.scene,
  facts: { ...shared.facts, metal: "float", hair: "float", smoothness: "float", shine: "float", offset: "float" },
  surface: `${PARTS}${INK}${SKIN}
int slot;
vec3 packed;

void surface(inout Surface s, Light l) {
  facts.form_normal = s.normal;
  vec2 uv = s.uv;
  // The inside of a double-sided part is painted at the second UV set.
  if (!s.front && has_back) {
    uv = s.uv2;
    s.colour = texture(back, uv).rgb;
  }
  vec3 lit = has_light ? texture(light, uv).rgb : vec3(1.0, 0.0, 0.0);
  slot = 4 - clamp(int(lit.r * 5.0), 0, 4);
  packed = has_areas ? texture(areas, uv).rgb : vec3(1.0, 0.0, 0.0);
  facts.hair = material.coded != 0 ? float((vertex_blue(s) >> 5) & 1) : float(material.hair);
  facts.skin = material.skin_slot != -2 ? (slot == material.skin_slot ? 1.0 : 0.0)
             : material.hair != 0 ? 0.0 : estimated_skin(s.colour);
  facts.metal = lit.g * material.gloss.x;
  facts.smoothness = min(packed.g * material.gloss.y, 1.0);
  facts.shine = lit.b;
  if (has_normal) {
    // The game reads 128 as level in red and green.
    vec3 bump = texture(normal, uv).rgb * 2.0 - vec3(1.004, 1.004, 1.0);
    s.normal = mapped(s, vec3(bump.xy, sqrt(max(1.0 - dot(bump.xy, bump.xy), 0.0))));
    facts.offset = 2.0 * bump.z;
  }
  // From the front, and not from far below, the game thins a lock over the brows and lashes.
  if (material.fringe != 0 && has_areas) {
    Head head = head_axes();
    float front = min(past(dot(head.forward, s.toward), 0.4, 1.0), past(dot(head.up, s.toward), -0.45, 0.0));
    s.opacity *= mix(1.0, packed.r, front * detail_behind(0.0));
  }
}`,
  shade: `${RAMP}${MATCAP}${HIGHLIGHT}${RIM}
vec3 shade(Surface s, Light l) {
  // Hair takes the key lowered to the horizon, so its rings stay on the crown.
  vec3 low = l.key - l.up * dot(l.key, l.up) * (1.0 - scene.hair_lift);
  vec3 toward = normalize(mix(l.key, low, facts.hair));
  float ndl = dot(s.normal, toward);
  float bend = material.coded != 0 && facts.hair < 0.5 ? s.vertex_colour.a : 0.0;
  float x = mix(ndl, underside(ndl, s.normal, toward, l.up), bend) + facts.offset;
  float open = min(reaches(dot(s.normal, l.key)), 1.0 - contact_shadow(l.key, scene.contact_reach));
  Bands bands = covered_by(bands_at(x, material.softness[slot]), open);
  vec3 light = light_through(bands, slot, l.key_colour);

  vec3 base = reflected_in(s.colour, s);
  vec3 cloth = pigment_of(base, facts.form_normal, s.normal, toward);
  float luma = dot(base, vec3(0.29, 0.6, 0.11));
  vec3 strand = (1.05 - 0.05 * luma) * pow(max(base, vec3(1e-5)), vec3(1.0 + 0.4 * luma));
  base = mix(mix(cloth, strand, facts.hair), base, facts.skin);

  vec3 f0 = mix(vec3(0.04), base, facts.metal);
  vec3 diffuse = base * (0.96 - 0.96 * facts.metal);
  vec3 shine = highlight(s, toward, x, f0) * light;
  vec3 lit = diffuse * light + shine + base * ambient_at(facts.form_normal, l);
  float glow = !has_areas ? 0.0 : material.split != 0 ? past(packed.b, 0.2, 1.0) : packed.b;
  // What shines past white, glows or rims the shape skips the grade, so the bloom can find it.
  return graded(lit) + max(shine - 1.0, vec3(0.0)) + base * material.emission[slot] * glow
       + rim_at(s, l, toward, light, diffuse, f0, open);
}`,
  outline: OUTLINE,
});
