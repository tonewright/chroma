# Rendering accuracy

The `WUWA` profile approximates character materials. Start with the [material examples](../README.md#choose-a-material)
and use the conventions below to interpret your maps. Upload base colour as sRGB and data maps as linear.

## Classic skin

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/tonewright/chroma/releases/download/v0.3.0/daylight-still.webp">
  <img src="https://github.com/tonewright/chroma/releases/download/v0.3.0/daylight.webp"
       alt="Contact shadows between the fingers of the Cadenza Body hand">
</picture>

*The moving key in Daylight shows how shadows soften between the fingers.*

| Input | Meaning |
| --- | --- |
| Light-map red | Fraction of the surface treated as skin |
| Light-map green | How much the narrow light boundary softens into a wider transition |
| Normal-map red and green | Tangent-space X and Y. The shader reconstructs positive Z. |
| Normal-map blue and alpha | Optional metallic and roughness values, enabled separately by `sheet` |

Without usable tangents the shader skips the normal map, including its packed channels.
With a full skin mask, the smooth mesh normal contributes 78% of the diffuse light angle.
Red scatters a little farther into shadow than green or blue. This estimates warmth at a shadow
edge without measuring thickness or adding a pass.

Skin has two flat tones, on bodies and faces alike: cream in the key and rose out of it, without
gloss. The lit tint, the key's share of the shade and the missing gloss follow a published
reconstruction of the game's shader. Skin takes half the key's hue, so a warm room tints it less
than cloth.

In shade, skin takes more of the surrounding light than hair. On pale skin in Daylight its blue
stays level with green. Without that a face under a hood turns brown. Two captures of the game set the hue. The brightness
lies between a night capture, where shade is darker, and a formula fitted to noon, where it is lighter.

For a known classic body, `response` accepts two nonnegative linear RGB colours,
`scattering` and `skinScattering`. The second also colours what shaded skin returns of the key.
Set `source` to `"mask"` for light-map red or to a constant fraction. `least` blends that
fraction toward one. Both fractions allow 0 through 1. Without a mask or override the shader
estimates skin from base colour. It leaves out strongly coloured, warm cloth, and may give a
pale body only part of these tones.

## Fabric and emission

| Classic body setting | Effect |
| --- | --- |
| `fabric: "satin"` | Adds a highlight along the weave and a broader sky reflection. The directional highlight requires tangents. |
| `fabric: "sheer"` | Adds backlighting and requests `coverage: "blend"`. Base alpha must encode opacity. |
| `sheet` | Set bit 0 for metal in normal-map blue and bit 1 for roughness in alpha. Use 3 for both. |

A skin mask suppresses fabric highlights on skin. Overlapping sheer layers can show
a fine pattern at fractional render scales. Keep solid coverage if alpha carries other data.

Use `WUWA.emissive` for a self-lit draw. It multiplies the base texture (white if absent)
by the material’s linear colour. Values above one can drive bloom in
Indoor and Neutral. For a pale centre,
set `values.core` to the extra linear RGB light. The weakest channel of the multiplied
colour controls the addition, from zero at 0.18 to full strength at 0.92. Opacity stays unchanged.

To light nearby cloth, set `spill` on the **receiving** classic body draw. Supply a finite
`centre` in posed mesh coordinates, a positive `radius` in scene units and nonnegative
linear RGB `colour`. Update the centre with the pose and use a rigid draw transform.
Light falls to zero at the radius. Keep it small because the effect ignores occluders.

## Face shadows

Supply `faceDistance` and `head` together. Use posed mesh coordinates before the draw
transform. Point `forward` through the nose and `right` toward the character’s right ear.
Update both with the head pose. Each axis must be finite and nonzero. After normalisation,
their absolute dot product must be at most 0.001.

| Channel | Meaning |
| --- | --- |
| Red | Shadow angle measured from straight ahead, divided by 180°. A value of 0.5 means side lighting. |
| Alpha | Weight at the original UV. Use zero for areas that should keep rounded lighting, such as ears. |
| Blue | Optional second gradient for small shadows and highlights. Enable with `faceContour: "blue"` only for a known layout. |

Paint the map for light from the character’s right. The shader mirrors U for light from
the left and blends the two thresholds near the centre line. It averages nine thresholds
per active side to reduce visible steps in 8-bit maps. Check both cheeks under a moving key.

At full weight the painted edge replaces geometric self-shadow and short contact shadows.
Cast shadows and fringe shadows still apply. Near vertical light, or without both inputs,
the shader falls back to rounded lighting. Supply `sphere` in mesh space to round the
surface around its centre. Otherwise the shader uses the surface normal.

## Eyes and hair

**Eyes.** Centre the iris at (0.5, 0.5) on the first UV set, with V increasing downward.
In `eyeDetail`, red paints a broad reflection, green darkens the rim and blue marks fixed
highlights. A moving glint follows the key. A lower arc suggests depth without moving
the pupil or refracting the texture. Without this map the eye uses rounded lighting.

Some characters keep both irises on one sheet, one in each half. For such an eye pass the base colour's
texture ID again as `irises`, and give the mesh a second UV set (`uvs2`) that lays each eye on its own half.
The colour and the green of `eyeDetail`, which has a pupil a side, are then read there. Red, blue and
the shape of the iris stay on the first set, centred as above. The unlit view shows the same iris.

- The texture does not show whether an eye works this way. Decide from the source material.
- With `irises` alone the eye keeps rounded lighting, without the warm shade or gloss that an unmarked eye without
  `eyeDetail` can take from its colour or normal map.
- Without `uvs2` the whole eye takes the one colour at the corner of the sheet.
- The material's `colour` does not tint a sheet read this way, and coverage still follows the first set.

**Hair.** Hair keeps its painted colour, with one tone in the key and one out of it. It has no
gloss of its own. In the `light` map, red paints highlights and green keeps a lock in the light
for longer. A painted highlight adds the same white to any hair, so it shows most on dark hair.
It closes in as the surface turns away and does not follow the light. In the key, hair is as
bright as cloth of its colour. Check the source before treating base alpha as coverage.

This follows a published reconstruction of the game's hair shader. The highlight's strength and
the reach of green are the game's usual values, as each character has its own. Newer characters
also have coloured highlight bands, which are not drawn. Some hair has a fixed shadow painted in
low green and some in base alpha. The maps do not say which, so neither is read.
Hair was compared by eye with night captures.

`Part.hairScattering` tints what shaded hair returns of the key, in linear RGB. Each channel is
a fraction in [0, 1]. Omit it for a cool grey, `[0.7, 0.7, 0.75]`. Black removes the return and
leaves the light around. Other materials reject the input with `INCOMPATIBLE_HAIR`. Invalid
fractions raise `INVALID_HAIR_SCATTERING`.

A host using [Gamut](https://github.com/tonewright/gamut) can pass `scattering` from
a verified hair material. The host resolves the part and any mod overrides. A shared
texture or a matching character name alone does not establish a material match.

### Fringe and eye visibility

Use `fringe: true` and the posed head axes on front hair. Pass the returned `screen`
roles to both materials. The fringe is `"foreground"` and an eye with `eyeDetail` is
`"detail"`. On a mapped face, the stronger of the fringe and cast shadows wins.

Scena checks the nearest surface behind the fringe. An intervening ordinary surface
blocks the eye. Near visible detail, Chroma reduces hair coverage by up to 60%,
fading toward profile. Another visible detail within 18 CSS pixels can contribute.
Fully hidden regions outside that range keep their coverage. Picking and inspection
retain the original geometry and coverage.

## Screen effects

| Room | Rim width (CSS px) | Contact reach (CSS px) | Contact strength |
| --- | ---: | ---: | ---: |
| Daylight | 6 | 22 | 0.80 |
| Indoor | 6 | 22 | 0.80 |
| Neutral | 3 | 12 | 0.52 |

The smooth mesh normal and visible depth guide the rim light. Its width is its reach
on a side edge that faces the key, and doubles as the key moves behind the character.
It narrows on upper and lower edges and as the surface turns to the camera, and ends
below one pixel.

The stronger of the contact and cast shadows wins. Setting contact strength to zero leaves
ambient occlusion active. Screen queries miss hidden and off-screen surfaces, so thin
intersections can shimmer at grazing angles.

`WUWA.outline` requests a 0.55 CSS pixel stroke with vertex green controlling taper.
Scena enforces a one-buffer-pixel minimum before taper and softens inner creases.
The outer stroke follows the projected normal and takes its tint from base colour
and skin fraction. It cannot smooth a polygonal silhouette.

## Scene lighting

Daylight uses a high key from the left and cool sky light. Indoor uses a lower warm
key from the right and a cooler fill. The beams follow the camera. Sky and ground
follow world up. Neither preset simulates reflections from nearby objects.

Daylight aims at the game's noon, where lit colours show about as they are painted. It has no
tone curve, exposure or bloom. Its scene value `clamped` is 1, so eyes, trim and `WUWA.emissive`
keep their hue and stop at white. Other colours clamp. Set it to 0 if you add bloom or a tone curve.

Its brightness follows a formula fitted to recordings of four characters in one place at noon,
not a direct comparison with the game. Shadows keep the shares of light described above, as that
formula knows little of them. The game's other hours have no preset.

The rim has its own light. `rim_colour` tints it, and `light.back` has no part in it. It stands
over the key's side, thirty degrees above the horizon, so it favours the lit edge and
strengthens as the key moves behind the character. The direction, shape and Daylight's colour
follow a published reconstruction of the game's shader. The strengths were derived from it for these
rooms and compared by eye with night captures.

| Environment | Exposure (stops) | Bloom threshold | Knee half-width | Strength |
| --- | ---: | ---: | ---: | ---: |
| Daylight | 0 | none | | |
| Indoor | -0.24 | 0.78 | 0.29 | 0.22 |

Scena applies exposure and RGB balance before bloom, then Indoor's filmic tone curve.
Threshold and knee use exposed linear luminance. Indoor and Neutral keep bloom inside
the silhouette. Daylight and Indoor also soften interior edges. If small highlights
lose detail, compare with `smoothEdges: false` on a copy of the finish settings.

## Comparing builds

1. Hold geometry, pose, texture levels, camera, lights, resolution and exposure fixed.
2. Compare the unlit map and silhouette first. Then vary the key and camera separately.
   Check shadow edges, moving highlights and a material you expect to stay unchanged.
3. Compare raw RGBA, coverage and opaque colour separately. For interior colour,
   use pixels whose entire 5 × 5 neighbourhood is opaque in both images.
4. Record the platform, browser, renderer and hardware or software path. Compare
   revisions on one backend before comparing backends.

The [WebGL tests](../tests/render.ts) and [benchmark](../bench/README.md) use generated
inputs. Repeatable frames establish rendering stability. A visual match to a game
requires a separate reference.

## Game validation

Compare the same build, shader variant, pose, textures, samplers and material constants.
Check camera and coverage before lighting, shadows and finishing. Identify the first
pass that differs. Claim pixel equality only for the matched frame and settings tested.
Keep game resources and recordings outside the repository.
