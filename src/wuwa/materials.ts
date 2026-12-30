import { shading } from "@tonewright/scena";
import { edges, stroke } from "./edges.js";
import { HEAD_WAY, ROUNDED } from "../head.js";
import { faceShade } from "./face.js";
import { eyeShade } from "./eye.js";
import { hairShade, hairSurface } from "./hair.js";
import { SPECULAR_SLOTS } from "./regions.js";
import { classic } from "./classic.js";
import { SKIN_RETURN, skinTone } from "./skin.js";
import { flatTones } from "./tones.js";

// What the lit pass is tuned by, the same for every part.
const TUNED = `
const float LIT_FALL = 0.675;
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
const surface = (facts: string) => `${TUNED}${HEAD_WAY}
vec4 packed;

void surface(inout Surface s, Light l) {
  facts.form_normal = s.normal;
  // Without tangents the game's own channels of it are left unread too.
  bool bumped = has_normal && dot(s.tangent.xyz, s.tangent.xyz) > 1e-8;
  packed = bumped ? texture(normal, s.uv) : vec4(0.5, 0.5, 0.0, 1.0);
  if (bumped) {
    vec2 xy = packed.rg * 2.0 - 1.0;
    s.normal = mapped(s, vec3(xy, sqrt(max(1.0 - dot(xy, xy), 0.0))));
  }
  vec4 lit = has_light ? texture(light, s.uv) : vec4(0.0);
  facts.skin = clamp((s.colour.r - s.colour.b) * 2.2, 0.0, 1.0);
  // Cloth as warm as skin is mostly more saturated.
  facts.flesh = facts.skin * smoothstep(0.2, 0.4, s.colour.b / max(s.colour.r, 1e-4));
  facts.returned = ${SKIN_RETURN};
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
    if (!has_light || material.family != 2) facts.zone = max(facts.zone, 1.0 - facts.rough);
    facts.responds = 1.0;
  }
${facts}
  facts.flesh *= 1.0 - facts.metal;
}`;

const TOON = `${edges}${flatTones}${skinTone}
float terminated(float ndl) {
  float width = edge_softness();
  return smoothstep(scene.terminator - width, scene.terminator + width, ndl) * mix(LIT_FALL, 1.0, clamp(ndl, 0.0, 1.0));
}

float opened() {
  float open = 1.0 - clamp(closed() * SPECULAR_OCCLUSION, 0.0, 1.0);
  return open * open;
}

vec3 scatter_band(float ndl, float skin) {
  float glow = 1.0 - smoothstep(0.0, 0.5, abs(ndl - scene.terminator));
  return mix(SUBSURFACE, SKIN_SUBSURFACE, skin) * (glow * (1.0 - facts.flesh));
}

vec3 room_light(Surface s) {
  if (!has_room) return vec3(0.0);
  float grazing = 1.0 - abs(dot(s.normal, s.toward));
  vec3 sample_colour = texture(room, s.normal.xy * 0.5 + 0.5).rgb;
  return sample_colour * s.colour * (MATCAP_STRENGTH * mix(1.0, MATCAP_GRAZE, grazing));
}

vec3 toon(Surface s, Light l, float ndl, float day, float skin, vec3 scatter) {
  vec3 form = facts.form_normal;
  // Skin stays flat in the key, so it leaves out the falloff every caller puts in.
  vec3 flesh = skin_tone(s, l, form, day / mix(LIT_FALL, 1.0, clamp(ndl, 0.0, 1.0)), 1.0);
  float up = scene.environment != 0 ? dot(form, l.up) : s.normal.y;
  vec3 ambient = mix(l.ground, l.sky, up * 0.5 + 0.5);
  float deep = smoothstep(scene.deep - scene.deep_softness, scene.deep + scene.deep_softness, ndl);
  vec3 dark = ambient * mix(scene.shadow, scene.shadow_warm, skin) * mix(1.0 - scene.deep_depth, 1.0, deep);
  vec3 bounce;
  if (scene.environment != 0) {
    // Broad fill from the open side and a warm return from the ground under the key.
    float facing = max(0.0, dot(form, l.fill) * 0.65 + 0.35);
    vec3 fill = l.fill_colour * mix(vec3(1.0), scene.bounce_warm, skin * 0.55);
    float down = 0.5 - 0.5 * up;
    vec3 ground = l.ground * l.key_colour * max(dot(l.key, l.up), 0.0);
    bounce = fill * (0.38 * facing * facing) + ground * (0.48 * down * down);
    ambient *= 0.65;
    dark *= 0.82;
    day *= 0.64 + 0.36 * clamp(ndl, 0.0, 1.0);
  } else {
    bounce = mix(l.fill_colour, scene.bounce_warm, skin) * 0.22 * max(dot(s.normal, l.fill), 0.0);
  }
  vec3 lit = s.colour * (mix(dark, ambient + l.key_colour * 0.82, day) + bounce);
  lit = mix(lit, flesh, facts.flesh);

  float open = 1.0 - min(0.68, closed() * scene.diffuse_occlusion);
  lit *= open;
  lit += rim_light(s, l, day) * (open * open);
  lit += s.colour * scatter * (SUBSURFACE_STRENGTH * skin * open);
  return lit + room_light(s);
}

vec3 highlight(Surface s, Light l, float skin, float metal) {
  return l.key_colour * mix(pow(max(s.colour, vec3(1e-4)), vec3(0.5 * skin)), s.colour, metal);
}

float highlight_angle(Surface s, Light l) {
  vec3 h = l.key + s.toward;
  return clamp(dot(s.normal, h) * inversesqrt(max(dot(h, h), 1e-8)), 0.0, 1.0);
}

// The game keeps gloss off skin.
vec3 surface_shine(Surface s, Light l, float along) {
  float bare = 1.0 - facts.flesh;
  if (facts.responds < 0.5) return l.key_colour * pow(along, SHEEN_TIGHT) * (facts.skin * SHEEN_STRENGTH * bare);
  float tight = mix(mix(mix(96.0, 8.0, clamp(facts.rough, 0.0, 1.0)), 150.0, facts.metal * 0.6), SKIN_TIGHT, facts.skin);
  return highlight(s, l, facts.skin, facts.metal) * pow(along, tight) * (facts.zone * mix(SPECULAR, SKIN_SPEC, facts.skin) * bare);
}

vec3 smooth_shine(Surface s, Light l, float day) {
  return surface_shine(s, l, highlight_angle(s, l)) * facts.shine * day * opened();
}
`;

const plainly = `${TOON}
vec3 shade(Surface s, Light l) {
  float ndl = dot(s.normal, l.key);
  float day = terminated(ndl) * visibility_at(l, ndl);
  return toon(s, l, ndl, day, facts.skin, scatter_band(ndl, facts.skin)) + smooth_shine(s, l, day);
}`;

const shared = {
  outline: stroke,
  facts: { form_normal: "vec3", returned: "vec3", skin: "float", flesh: "float", metal: "float", hair: "float", zone: "float", rough: "float", responds: "float", shine: "float" },
  scene: {
    environment: "int", rim_width: "float", contact_reach: "float", contact_strength: "float", diffuse_occlusion: "float",
    shadow: "vec3", shadow_warm: "vec3", bounce_warm: "vec3", rim_colour: "vec3", rim_strength: "float",
    round: "float", terminator: "float", softness: "float", deep: "float", deep_softness: "float", deep_depth: "float",
  },
} as const;

const textures = ["normal", "light", "room"] as const;
/**
 * `sheet` is which of the normal map's packed channels vary, 1 the blue and 2 the alpha; `since3` whether the part is
 * one of 3.0's; `family` what its light map is: 0 a mask whose red is skin, 1 the one of 3.0, 2 a highlight strip.
 */
const values = { sheet: "int", since3: "int", family: "int" } as const;

const MASKED = "  if (has_light && material.family == 0) facts.flesh = facts.skin = clamp(lit.r, 0.0, 1.0);";

/** Classic body shading and the fallback for an unclassified part. */
export const body = shading({
  ...shared, name: "wuwa.body", textures,
  values: { ...values, scattering: "vec3", skin_scattering: "vec3", skin_control: "vec3",
    fabric: "int", source_ball: "vec4", spill: "vec3" },
  facts: { ...shared.facts, ...classic.facts },
  surface: surface(MASKED + classic.afterNormalMap),
  shade: `${TOON}\n${classic.shade}`,
});

/** Region IDs select the skin fraction and highlight strength for mapped bodies. */
export const body3 = shading({
  ...shared, name: "wuwa.body3", textures: [...textures, "areas"], until: "wuwa.body",
  values: { ...values, channel: "int", scale: "float", mask: "int", shift: "int", second: "int", skin: "vec3", specular: `float[${SPECULAR_SLOTS}]`, tables: "ivec2" },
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
    if (material.tables.x != 0) facts.flesh = facts.skin = max(at + 0.5 >= material.skin.x && at - 0.5 <= material.skin.y ? 1.0 : 0.0, material.skin.z);
    // A region past the table's last is weighed by none of it, so it takes no highlight.
    if (material.tables.y != 0) facts.shine = region < ${SPECULAR_SLOTS} ? min(material.specular[region], 1.0) : 0.0;
  }
  if (has_light && material.family == 1) facts.metal = clamp(lit.g * 1.11, 0.0, 1.0);`)}`,
  shade: plainly,
});

/** Faces and eyes without iris detail share a rounded fallback. Only a face binds a shadow threshold. */
export const face = shading({
  ...shared, name: "wuwa.face", textures: [...textures, "face_distance"],
  values: { ...values, ball: "vec4", head_forward: "vec3", head_right: "vec3", contour: "int", iris: "int" }, until: "wuwa.body",
  // Whatever is warm on a face is skin, however dark it is painted. A brown iris is not.
  surface: surface(`  facts.flesh = clamp(2.8 * (1.0 - s.colour.b / max(s.colour.r, 1e-4)), 0.0, 1.0);\n${MASKED}\n  if (material.iris != 0) facts.flesh = 0.0;`),
  shade: TOON + ROUNDED + faceShade,
});

/** Optional iris detail uses its own shader so a face never pays for a second map. */
export const eye = shading({
  ...shared, name: "wuwa.eye", textures: [...textures, "eye_detail"],
  values: { ...values, ball: "vec4" }, until: "wuwa.face",
  surface: surface("  facts.flesh = facts.skin = 0.0;"),
  shade: TOON + ROUNDED + eyeShade,
});

/** Red paints highlights and green keeps a lock in the light for longer. */
export const hair = shading({
  ...shared, name: "wuwa.hair", textures, until: "wuwa.body",
  values: { ...values, head_forward: "vec3", hair_scattering: "vec3" },
  facts: { ...shared.facts, painted: "float", held: "float" },
  surface: surface(hairSurface),
  shade: TOON + hairShade,
});

/** Vertex green controls outline width. */
export const TAPER = 1;
