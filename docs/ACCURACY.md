# Rendering accuracy

## Classic skin

The classic profile combines a skin mask, a tangent-space normal and a base colour.
Changli's Foundation 01 F5 fit is the first review case. No branch identifies that fit.

| Input | Use |
| --- | --- |
| Light-map red | Fraction of the surface treated as skin |
| Light-map green | Balance between a narrow cel transition and a broader roll into shadow |
| Normal-map red and green | Tangent-space direction with the positive third component reconstructed |
| Varying normal-map blue and alpha | Classic metallic and roughness inputs where the host identifies them |
| Constant auxiliary channels | Keep the fallback response. Constant bytes alone do not establish roughness |

The shader records the key light's angle against the smooth mesh normal before applying
normal detail. The broad band uses both angles. Its minimum width follows the screen-space
derivative to reduce flicker at a distance. An analytic ramp works without a proprietary
ramp texture. The green channel's exact transfer function remains unverified.

The shadow edge receives a warm scattering term. A cooler fill preserves shape farther
into shadow. The mapped normal controls a broad sheen and a narrower highlight. Shadow
visibility and occlusion attenuate highlights. A zero skin mask leaves the ordinary
material response in place. The analytic skin ramp needs no extra texture.

A host may supply `SkinResponse` to `wornBy` for a known classic body. Its two RGB
colours are linear. `source` selects mask red or a constant fraction. `least` blends
that fraction toward one. Both fractions are in the closed interval from zero to one.
Explicit zero is valid. Invalid values, missing requested masks and incompatible families
are rejected. The default response is an estimate.

## Screen effects

All four shadings use the smooth mesh normal to orient the rim. A depth drop toward
the projected normal strengthens it on the back light's side. The key shadow uses
the stronger of the shadow map and a short ray toward the key. This avoids applying
the same shadow twice. Ambient occlusion also attenuates the rim and bounce.

| Room | Rim width (CSS px) | Contact reach (CSS px) | Contact strength |
| --- | ---: | ---: | ---: |
| Gallery | 7 | 22 | 0.80 |
| Studio | 5 | 18 | 0.72 |
| Neutral | 3 | 12 | 0.52 |

Gallery uses a warm key above the camera and a cool backlight below it. The profile
reduces bloom and omits the floor reflection. Other profiles can still use the
general Gallery room. In all three character rooms, bright surfaces bloom inside
the silhouette. The exterior halo is disabled to keep the contour legible against
different backgrounds. This is a preview choice. Contact strength controls only the short shadow ray.
`diffuse_occlusion` attenuates the surface and its rim. Specular occlusion has its
own response. Both remain active when contact strength is zero.

`WUWA.outline` requests a 0.55 CSS pixel stroke with vertex green for taper and a
soft inner line. Scena applies a minimum of one drawing-buffer pixel before taper. The outer
stroke mixes the frame colour with a pigment derived from base colour and skin fraction.
The profile preserves the authored mesh and coverage. It cannot round a polygonal silhouette.

Scena reuses visible depth. At the pinned revision each shaded pixel can read up to
12 depth samples for rim coverage and 12 for contacts. With non-casting draws,
each candidate contact can also read a caster mask. A non-caster contributes to
the silhouette and cannot cast a contact shadow. The outline uses a material
program in the existing outline pass. Hidden surfaces and off-screen occluders are absent
from the depth queries. Thin intersections can still shimmer or show bands at grazing angles.

## Scene lighting

Daylight uses a high key from the left with cool sky light. Indoor uses a lower
warm key from the right and a cooler fill. The beams follow the camera. The
smooth mesh normal and world up determine how much light comes from the sky
and ground. A broad fill illuminates the side facing it. The ground returns
some key light to downward-facing surfaces when the key is above the horizon.
Ambient occlusion attenuates both contributions. These are estimates for
previewing materials. They cannot reproduce light reflected from nearby objects.

The filmic curve softens the transition out of black and rolls bright colours
toward white. Scena applies exposure and RGB balance before selecting bright
pixels. Bloom stays inside the silhouette. The CSS background is independent.

| Environment | Exposure (stops) | Bloom threshold | Knee half-width | Strength |
| --- | ---: | ---: | ---: | ---: |
| Daylight | +0.18 | 1.15 | 0.42 | 0.18 |
| Indoor | -0.24 | 0.78 | 0.29 | 0.22 |

The threshold and knee use exposed linear luminance. Positive knee widths use
16 bilinear reads per reduced pixel in the existing bloom pass. The lighting
estimate adds no texture reads. Gallery, Studio and Neutral keep their original
lighting model, tone curve and bloom filter.

For a control, retain the scene, bloom and tone curve and omit `finish.exposure`
and `finish.balance`. The WebGL tests check grading on skin and cloth, isolate
fill and tone mapping, verify unlit and replayed pixels, and test bloom at an
extra 1.25 stops with a transparent background.

## Comparing builds

1. Hold geometry, pose, skin, map levels, camera, lights, resolution and exposure fixed.
2. Check the unlit map and silhouette first. Inspect the hand, elbow and knee at close
   range. Use more than one light direction and look for unstable highlights.
3. Compare raw RGBA bytes, coverage and opaque colour separately. For an interior measure,
   include only pixels whose entire 5 × 5 neighbourhood is opaque in both images.
   Small alpha values can amplify colour differences when stored without premultiplication.
4. Record the platform, renderer and software or hardware path. Run the same revision
   across platforms separately from measuring a change within one platform.

The synthetic test checks identical inputs through the fit and part selectors, a zero
skin mask, green-channel sensitivity, explicit overrides, normal detail and unlit output.
The material sample test disables rim light and contact shadows separately,
changes the camera and key light, then checks that restoring the scene restores every byte.
It cannot measure resemblance to a game.

## Game validation

A matched recording is optional. For a claim of exact agreement, match the effective
draw to its build, shader variant, pose, material constants, textures and samplers.
Check the camera and coverage before comparing the lighting, shadows, exposure and
finishing passes. Compare the same presented frame and report the first divergent pass.
Only report exact agreement for a matched frame with zero changed output pixels.
Keep recordings and game resources outside this repository.
