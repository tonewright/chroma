// Wuthering Waves' look, as Scena takes one: what each kind of part reads, and its GLSL. Data, so it imports nothing.

// What the lit pass is tuned by, the same for every part.
const TUNED = `
const float RIM_EDGE = 6.0;
const float RIM_ALBEDO = 0.8;
const float BACK_EDGE = 2.6;
const float LIT_FALL = 0.675;
const float HAIR_PAINTED = 0.35;
const float HAIR_TIGHT = 42.0;
const float HAIR_SECOND = 14.0;
const float HAIR_SHIFT = 0.28;
const float HAIR_STRENGTH = 0.70;
const float SHEEN_TIGHT = 20.0;
const float SHEEN_STRENGTH = 0.05;
const float SKIN_TIGHT = 18.0;
const float SKIN_SPEC = 0.10;
const float SPECULAR = 0.30;
const float SPECULAR_OCCLUSION = 1.4;
const float SHADOW_DEPTH = 0.55;
const vec3 SUBSURFACE = vec3(0.400, 0.400, 0.400);
const vec3 SKIN_SUBSURFACE = vec3(0.939, 0.604, 0.407);
const float SUBSURFACE_STRENGTH = 0.16;
const float MATCAP_STRENGTH = 0.18;
const float MATCAP_GRAZE = 1.5;
`;

// Every part's normal, and what its sheets say of it, then what one kind of part does after.
const surface = (facts: string) => `${TUNED}
vec4 packed;

void surface(inout Surface s, Light l) {
  // Without tangents the game's own channels of it are left unread too.
  bool bumped = has_normal && dot(s.tangent.xyz, s.tangent.xyz) > 1e-8;
  packed = bumped ? texture(normal, s.uv) : vec4(0.5, 0.5, 0.0, 1.0);
  if (bumped) {
    vec2 xy = packed.rg * 2.0 - 1.0;
    s.normal = mapped(s, vec3(xy, sqrt(max(1.0 - dot(xy, xy), 0.0))));
  }
  vec4 lit = has_light ? texture(light, s.uv) : vec4(0.0);
  facts.skin = clamp((s.colour.r - s.colour.b) * 2.2, 0.0, 1.0);
  facts.shine = 1.0;
  facts.rough = 0.5;
  if (has_light && material.family == 2) {
    facts.zone = lit.g;
    facts.rough = mix(0.5, lit.g, 0.5) + lit.a * 0.25;
    facts.responds = 1.0;
  }
  // Below 3.0 the normal map's alpha is roughness whole; from 3.0 on it is split at 0.9.
  if (bumped && (material.sheet & 2) != 0) {
    facts.rough = material.since3 != 0 ? min(packed.a, 0.9) / 0.9 : packed.a;
    facts.zone = max(facts.zone, 1.0 - facts.rough);
    facts.responds = 1.0;
  }
${facts}
}`;

// Classic skin uses the mask on the shadow boundary. Filtering the boundary
// over one fragment keeps a tight cel edge stable when the camera recedes.
const CLASSIC = `
vec3 body_light(Surface s, Light l, float ndl, float visibility) {
  float width = max(scene.softness, 0.5 * fwidth(ndl));
  float signed_distance = ndl - scene.terminator;
  float ramp = smoothstep(-width, width, signed_distance);
  float day = ramp * mix(LIT_FALL, 1.0, clamp(ndl, 0.0, 1.0)) * visibility;
  float skin = facts.skin;
  vec3 scatter = material.skin_control.x > 0.0
      ? mix(material.scattering, material.skin_scattering, skin)
      : mix(SUBSURFACE, SKIN_SUBSURFACE, skin);
  // A soft warm edge on the shadow side, narrowing on the lit side.
  float shoulder = 1.0 - smoothstep(0.0, max(0.32, width), abs(signed_distance));
  float transmission = shoulder * (1.0 - 0.65 * ramp) * visibility;
  vec3 light = toon(s, l, ndl, day, skin, scatter * transmission);
  return light + smooth_shine(s, l, day);
}`;

const TOON = `
float terminated(float ndl) {
  return smoothstep(scene.terminator - scene.softness, scene.terminator + scene.softness, ndl) * mix(LIT_FALL, 1.0, clamp(ndl, 0.0, 1.0));
}

float opened() {
  float open = 1.0 - clamp(closed() * SPECULAR_OCCLUSION, 0.0, 1.0);
  return open * open;
}

vec3 scatter_band(float ndl, float skin) {
  float glow = 1.0 - smoothstep(0.0, 0.5, abs(ndl - scene.terminator));
  return mix(SUBSURFACE, SKIN_SUBSURFACE, skin) * glow;
}

vec3 toon(Surface s, Light l, float ndl, float day, float skin, vec3 scatter) {
  vec3 ambient = mix(l.ground, l.sky, s.normal.y * 0.5 + 0.5);
  float deep = smoothstep(scene.deep - scene.deep_softness, scene.deep + scene.deep_softness, ndl);
  vec3 dark = ambient * mix(scene.shadow, scene.shadow_warm, skin) * mix(1.0 - scene.deep_depth, 1.0, deep);
  vec3 bounce = mix(l.fill_colour, scene.bounce_warm, skin) * 0.22 * max(dot(s.normal, l.fill), 0.0);
  vec3 lit = s.colour * (mix(dark, ambient + l.key_colour * 0.82, day) + bounce);

  float turned = 1.0 - max(dot(s.normal, s.toward), 0.0);
  lit += mix(scene.rim_colour, scene.rim_colour * s.colour, RIM_ALBEDO) * (pow(turned, RIM_EDGE) * scene.rim_strength * (1.0 - day * 0.75));
  lit += l.back_colour * s.colour * (max(dot(s.normal, l.back), 0.0) * pow(turned, BACK_EDGE) * scene.back_strength);

  lit += s.colour * scatter * (SUBSURFACE_STRENGTH * skin);
  if (has_room) lit += texture(room, s.normal.xy * 0.5 + 0.5).rgb * s.colour * (MATCAP_STRENGTH * mix(1.0, MATCAP_GRAZE, 1.0 - abs(dot(s.normal, s.toward))));
  return lit;
}

vec3 highlight(Surface s, Light l, float skin, float metal) {
  return l.key_colour * mix(pow(max(s.colour, vec3(1e-4)), vec3(0.5 * skin)), s.colour, metal);
}

vec3 smooth_shine(Surface s, Light l, float day) {
  float along = max(dot(s.normal, normalize(l.key + s.toward)), 0.0);
  if (facts.responds < 0.5) return l.key_colour * pow(along, SHEEN_TIGHT) * facts.skin * SHEEN_STRENGTH * facts.shine * day * opened();
  float tight = mix(mix(mix(96.0, 8.0, clamp(facts.rough, 0.0, 1.0)), 150.0, facts.metal * 0.6), SKIN_TIGHT, facts.skin);
  return highlight(s, l, facts.skin, facts.metal) * pow(along, tight) * facts.zone * mix(SPECULAR, SKIN_SPEC, facts.skin) * facts.shine * day * opened();
}
`;

const plainly = `${TOON}
vec3 shade(Surface s, Light l) {
  float ndl = dot(s.normal, l.key);
  float day = terminated(ndl) * mix(1.0, reaches(ndl), SHADOW_DEPTH);
  return toon(s, l, ndl, day, facts.skin, scatter_band(ndl, facts.skin)) + smooth_shine(s, l, day);
}`;

const shared = {
  facts: { skin: "float", metal: "float", hair: "float", zone: "float", rough: "float", responds: "float", shine: "float" },
  scene: {
    shadow: "vec3", shadow_warm: "vec3", bounce_warm: "vec3", rim_colour: "vec3", rim_strength: "float", back_strength: "float",
    round: "float", terminator: "float", softness: "float", deep: "float", deep_softness: "float", deep_depth: "float",
  },
} as const;

const textures = ["normal", "light", "room"] as const;
/**
 * `sheet` is which of the normal map's packed channels vary, 1 the blue and 2 the alpha; `since3` whether the part is
 * one of 3.0's; `family` what its light map is: 0 a mask whose red is skin, 1 the one of 3.0, 2 a highlight strip.
 */
const values = { sheet: "int", since3: "int", family: "int" } as const;

const MASKED = "  if (has_light && material.family == 0) facts.skin = clamp(lit.r, 0.0, 1.0);";

/** A body before 3.0, and a part nothing names. */
export const body = {
  ...shared, name: "wuwa.body", textures,
  values: { ...values, scattering: "vec3", skin_scattering: "vec3", skin_control: "vec3" },
  surface: surface(`${MASKED}
  if (material.skin_control.x > 0.0) {
    float signal = material.skin_control.z < 0.0 ? lit.r : material.skin_control.z;
    facts.skin = mix(signal, 1.0, material.skin_control.y);
  }
  if (material.since3 == 0 && (material.sheet & 1) != 0) facts.metal = bumped ? packed.b : 0.0;`),
  shade: `${TOON}
${CLASSIC}
vec3 shade(Surface s, Light l) {
  float ndl = dot(s.normal, l.key);
  return body_light(s, l, ndl, mix(1.0, reaches(ndl), SHADOW_DEPTH));
}`,
} as const;

/** A body of 3.0: an ID map of regions, each skin or not and as shiny as its game shader has it. */
export const body3 = {
  ...shared, name: "wuwa.body3", textures: [...textures, "areas"], until: "wuwa.body",
  values: { ...values, channel: "int", scale: "float", mask: "int", shift: "int", second: "int", skin: "vec3", specular: "float[5]", tables: "ivec2" },
  surface: `
int region_at(vec2 uv, vec4 lit) {
  ivec2 size = textureSize(areas, 0);
  int v = int(texelFetch(areas, clamp(ivec2(fract(uv) * vec2(size)), ivec2(0), size - 1), 0)[material.channel] * material.scale);
  int high = material.shift >= 0 ? v >> material.shift : 0;
  return material.second >= 0 && high > 0 && lit[material.second] >= 0.5 ? high : v & material.mask;
}
${surface(`${MASKED}
  if (has_areas) {
    int region = region_at(s.uv, lit);
    float at = float(region);
    if (material.tables.x != 0) facts.skin = max(at + 0.5 >= material.skin.x && at - 0.5 <= material.skin.y ? 1.0 : 0.0, material.skin.z);
    // A region past the table's last is weighed by none of it, so it takes no highlight.
    if (material.tables.y != 0) facts.shine = region < 5 ? min(material.specular[region], 1.0) : 0.0;
  }
  if (has_light && material.family == 1) facts.metal = clamp(lit.g * 1.11, 0.0, 1.0);`)}`,
  shade: plainly,
} as const;

/** A face or an eye, its terminator drawn as if on the ball it was fitted: `ball` is its centre in the mesh's numbers, and 1, or zeros. */
export const face = {
  ...shared, name: "wuwa.face", textures, values: { ...values, ball: "vec4" }, until: "wuwa.body",
  surface: surface(MASKED),
  shade: `${TOON}
vec3 shade(Surface s, Light l) {
  vec3 way = material.ball.w > 0.0 ? normalize(mix(s.normal, normalize(s.eye - to_eye(material.ball.xyz)), scene.round)) : s.normal;
  float ndl = dot(way, l.key);
  float day = terminated(ndl) * mix(1.0, reaches(ndl), SHADOW_DEPTH);
  return toon(s, l, ndl, day, facts.skin, scatter_band(ndl, facts.skin)) + smooth_shine(s, l, day);
}`,
} as const;

/** Hair: two bands along the strand, and the strip its light map paints. */
export const hair = {
  ...shared, name: "wuwa.hair", textures, values, until: "wuwa.body",
  surface: surface("  facts.hair = 1.0;"),
  shade: `${TOON}
float band(vec3 along, vec3 half_way) {
  float d = dot(along, half_way);
  return sqrt(max(1.0 - d * d, 0.0));
}

vec3 shade(Surface s, Light l) {
  float ndl = dot(s.normal, l.key);
  float day = terminated(ndl) * mix(1.0, reaches(ndl), SHADOW_DEPTH);
  vec3 lit = toon(s, l, ndl, day, facts.skin, scatter_band(ndl, facts.skin));
  if (facts.responds < 0.5 || dot(s.tangent.xyz, s.tangent.xyz) < 1e-8) return lit + smooth_shine(s, l, day);
  vec3 strand = normalize(s.tangent.xyz);
  vec3 half_way = normalize(l.key + s.toward);
  vec3 high = highlight(s, l, facts.skin, facts.metal);
  float first = pow(band(normalize(strand + s.normal * HAIR_SHIFT), half_way), HAIR_TIGHT);
  float second = pow(band(normalize(strand - s.normal * HAIR_SHIFT), half_way), HAIR_SECOND);
  float painted = has_light ? texture(light, s.uv).g : 0.0;
  return lit + ((high * first + high * s.colour * second * 0.6) * facts.zone * HAIR_STRENGTH + high * painted * HAIR_PAINTED) * day * opened();
}`,
} as const;

/** Every look of the game, each named for the kind of part that wears it. */
export const LOOKS = [body, body3, face, hair] as const;

/** The channel of the vertices' colour the game's outline is as wide as, its green. */
export const TAPER = 1;

/** The studio the look is tuned in, its beams in the eye's space. */
export const STUDIO = {
  key: { to: [0.6, 0.5, 0.62], colour: [1, 0.96, 0.9] },
  fill: { to: [-0.5, -0.2, 0.3], colour: [0.52, 0.6, 0.78] },
  back: { to: [-0.45, 0.35, -0.82], colour: [1, 0.83, 0.66] },
  sky: [0.3, 0.33, 0.4],
  ground: [0.17, 0.15, 0.14],
} as const;

/** What each of the looks takes for a whole frame in that studio. */
export const RIG = {
  shadow: [0.7, 0.76, 0.96], shadow_warm: [1, 0.62, 0.58], bounce_warm: [0.78, 0.52, 0.48], rim_colour: [1, 0.88, 0.76], rim_strength: 0.14, back_strength: 1.1,
  round: 0.75, terminator: 0.25, softness: 0.055, deep: -0.25, deep_softness: 0.3, deep_depth: 0.3,
} as const;
