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
material response in place. The changes add no render pass or texture lookup.

A host may supply `SkinResponse` to `wornBy` for a known classic body. Its two RGB
colours are linear. `source` selects mask red or a constant fraction. `least` blends
that fraction toward one. Both fractions are in the closed interval from zero to one.
Explicit zero is valid. Invalid values, missing requested masks and incompatible families
are rejected. The default response is an estimate.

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
It cannot measure resemblance to a game.

## Game validation

A matched recording is optional. For a claim of exact agreement, match the effective
draw to its build, shader variant, pose, material constants, textures and samplers.
Check the camera and coverage before comparing the lighting, shadows, exposure and
finishing passes. Compare the same presented frame and report the first divergent pass.
Only report exact agreement for a matched frame with zero changed output pixels.
Keep recordings and game resources outside this repository.
