# Rendering accuracy

## Classic skin

The classic profile combines a skin mask, a tangent-space normal and a base colour.
Changli's Foundation 01 F5 fit is the first review case. No branch identifies that fit.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="images/hand.png">
  <img src="https://github.com/tonewright/chroma/releases/download/v0.1.0/daylight.webp"
       alt="Contact shadows between the fingers of the Cadenza Body hand">
</picture>

*The moving key in Daylight shows how shadows soften between the fingers.
The reduced-motion view shows the same hand in Gallery.*

| Input | Use |
| --- | --- |
| Light-map red | Fraction of the surface treated as skin |
| Light-map green | Balance between a narrow cel transition and a broader roll into shadow |
| Normal-map red and green | Tangent-space direction with the positive third component reconstructed |
| Varying normal-map blue and alpha | Classic metallic and roughness inputs where the host identifies them |
| Constant auxiliary channels | Keep the fallback response. Constant bytes alone do not establish roughness |

The classic shader blends the key light's angle against the smooth mesh normal
with its angle against the mapped normal. On full skin the mesh contributes
78%. This angle drives both the diffuse transition and the shadow bias.
The mapped normal still controls the broad sheen and the narrower highlight.

The transition combines a narrow band and a broad roll into shadow. Both
follow the room's softness and cover at least half the screen-space derivative
of the light angle on either side. Mask green controls the blend between the
bands. Its exact transfer function remains unverified.

Red light reaches farther into shadow than green, then blue. The three
widths are measured in the dot product of the normal and light direction.
The scattering contribution falls as direct light increases. A partially
shadowed surface can retain some warmth, limited by key visibility and
ambient occlusion. A black key, zero skin mask or fully metallic texel
suppresses this contribution. Without a mask or explicit response the
shader keeps its base-colour fallback.

This analytic response estimates how light spreads near a shadow edge.
It uses no additional passes, texture reads or per-character ramp.
It cannot measure skin thickness or transport light through a finger.

A host may supply `SkinResponse` to `wornBy` for a known classic body. Its two RGB
colours are linear. `source` selects mask red or a constant fraction. `least` blends
that fraction toward one. Both fractions are in the closed interval from zero to one.
Explicit zero is valid. Invalid values, missing requested masks and incompatible families
are rejected. The default response is an estimate.

## Fabric and emission

On a classic Body, `fabric: "satin"` adds a grazing reflection along the
weave and a broader sky return. Downward folds absorb more of the
light in channels where the dye is dark. A missing tangent disables the directional
lobe. A verified skin mask suppresses fabric on skin. Set bit zero of
`sheet` when blue in the linear normal map describes metal and bit one when
alpha describes roughness. Without metal evidence the draw stays textile.
A soft strip in the reflected sky follows polished trim. Its width increases
with roughness and the projected variation of the normal. A broader
reflection beneath it keeps a bend visible as the strip moves across it.
Both receive sky light when the direct key is off.

Use `fabric: "sheer"` to add backlighting and request `coverage: "blend"`.
The base texture supplies opacity. Scena resolves partial coverage with
multisampling. A fine pattern can remain on overlapping layers, especially
at fractional render scales. This estimates thin cloth without refraction
or measured thickness. Keep solid coverage when alpha carries other data.

`WUWA.emissive` multiplies the sampled base by the material's linear colour.
An absent base is white. Supply a colour above one for bright accents and
let Scena apply the frame's exposure, bloom and tone curve. The host chooses
the emitter mesh, coverage, outline and shadow casting. Bloom halo applies
to the whole image. The default rooms keep exterior bloom off.

For a bright centre with coloured tips, pass `values: { core: [2, 1, 0.5] }`
to `WUWA.emissive.material`. This adds linear RGB light after the base
multiplier. The weakest channel drives a smooth transition from zero
at 0.18 to the full addition at 0.92. Omitting `core` adds no light.
The core leaves opacity and unlit inspection unchanged. Particle geometry
and motion belong to the host.

A classic receiver may also supply `spill` with a finite `centre` in posed
mesh coordinates, a positive `radius` in scene units and nonnegative linear
RGB `colour`. Update the centre with the pose. The smooth mesh normal
controls the direct response. A weaker diffuse contribution wraps around
folds. Both fall to zero at the radius with zero slope. Use a rigid draw
transform so the radius and distances in eye space agree. The light affects
only that draw. It approximates one nearby source
without visibility rays. Keep its radius small to limit light leaking
through folds. Invalid light values throw a RangeError. Fabric and spill
on other material families throw an Error.

The costume response reuses the classic surface samples. An emitter adds
a draw with an optional base texture. Neither requires a new render pass.

## Face shadows

A host can supply a linear `faceDistance` texture and `head` axes for a Face.
Red gives the angle from straight ahead at which the surface enters shadow,
divided by 180 degrees. A value of 0.5 puts the boundary at side light.
This is the preview's input convention. Convert other layouts before binding.

The map describes light from the character's right. For light from the left,
the shader reflects the first UV coordinate about 0.5. The two thresholds blend
near the centre line. Alpha at the original UV controls how much of this
response to use. Zero leaves features such as ears on the fitted sphere or
surface normal. The transition spans at least 1.3 pixels along the gradient. Its
minimum angular half-width increases from 0.011 to 0.019 as the key rises. Near a
vertical key the shader fades to the same rounded fallback. Cast shadows
still apply.

Supply perpendicular forward and right directions in the posed mesh space
before the draw transform. Update them when the head turns relative to the mesh.
Chroma normalises both and rejects nonfinite, zero or nonperpendicular axes when
the map is present. The absolute dot product must be at most 0.001 after
normalisation. Missing axes or a missing map disable this path. Eyes ignore it.

At close range, a single step in an 8-bit threshold can move a whole strip of
skin into shadow. The shader averages nine nearby thresholds before comparing
the result with the key angle. The radius is bounded by seven texels per axis
and 0.008 in UV space. The centre alpha stays independent. This costs up to ten
map reads on one side or eighteen near the centre line, with no extra pass.

Set `faceContour: "blue"` only when blue carries a second gradient for
small features such as a nose shadow. The shader samples both centre
texels and mirrors the gradient with the key. It darkens low values on
the lit plane and uses the opposite gradient for a narrow ridge of light
on the shaded plane. A peak in blue above the primary red gradient can
admit light on the shadowed cheek under a side key. This accent follows
the painted shape and fades before the key reaches the back of the head.
All three effects fade as the key approaches the centre line. Leave
the field out for red-only maps or an unknown layout. The
gradient interpretation is a preview estimate.

The secondary gradient casts a partial shadow, preserving some direct
light at full relief. A pink tint in the direct light fades toward the
cooler ambient return across the painted boundary.

The painted response replaces the short contact ray and geometric light
boundary at full weight. Layering them can produce a second shadow on the
nose or lips. With a fitted sphere, a broad view-dependent term lifts the
centre of the face in direct and indirect light. Without a fitted sphere,
the shader skips that term to avoid accentuating individual polygons.
Ground light adds a warm return on downward-facing skin. The face
retains 80% of the usual cast shadow strength and a lighter ambient
occlusion response. These are preview estimates. Compare candidate gradients
under light from both sides before choosing a channel in the host.

## Eyes and hair

`eyeDetail` is an optional linear texture on an Eye. The iris should be centred
at (0.5, 0.5) on the first UV set, with V increasing downward. Red paints a broad
reflection, green darkens the rim and blue marks small fixed reflections.
The fixed reflections receive sky light even under the fringe. A separate
highlight follows the camera-space key across the iris. The UV footprint
broadens the moving reflection and reduces its peak on small eyes.
The upper lid attenuates the iris. A radial mask darkens the pupil
before adding the reflections, with a filtered boundary at small sizes.
A lower band picks up a tinted return from the ground and gathers more
direct light opposite the moving glint. The approximation assumes a
centred iris. It moves neither the pupil nor the painted texture.
The fitted sphere controls the light response. Red also strengthens a lower arc
that receives sky and fill light and fades toward the rim. Dividing the
squared pigment by its strongest channel preserves colour in dim irises.
A lower bound on the divisor keeps near-black pupils dark. The arc
estimates depth without refracting the base texture.
Without the sheet the eye retains its rounded lighting. A mapped eye uses one
extra texture sample. Both paths use the existing surface pass.

Hair reads the existing linear highlight sheet once. Red marks painted accents
and green sets the strength of the two strand highlights. The tangent sign and
normal orient the strand along the V axis. Angular derivatives widen and dim a
highlight narrower than a pixel. If the tangent frame collapses, the painted
accents remain. The sky lights upward-facing accents and strands independently
of the key. The broad reflection passes through a colour
filter derived from the strongest channel of the base texture. A second
application estimates a longer path through the fibres. Sky light that
reaches shaded locks depends on the overlap between the light colour
and the hair pigment. Ambient occlusion attenuates this return more
gently than it attenuates surface glints. On bright locks facing the
key, the upper band filters the sky through the pigment a second time.
The reflected colour follows the sky and fades out of the surface tint
as the sky darkens. Where sky and dye share a strong channel, a
further broad reflection favours it over wavelengths the dye absorbs.

A rear key adds a tinted band across the fibres and a narrower band at
grazing angles. Both favour the side facing the key and respond to cast
shadows. Green strengthens both bands. Red keeps painted accents in the
broad response. A collapsed tangent fades the directional term toward
an even response. This estimates transmission without measuring thickness.
Mapped hair uses a quarter of the room's contact strength to avoid dark
blocks across folded locks. Without a light map the shader uses ordinary
surface gloss and the full contact strength.

The host chooses coverage separately. Some opaque locks use diffuse alpha for
an effect. Treating every such texture as a cutout can remove the fringe. Check
the original draw and the tips of the strands before choosing coverage.

### Fringe and eye visibility

A `Hair` part with `fringe: true` requires the same posed axes as the face.
Chroma assigns it the foreground role. A mapped eye receives the detail role.
Pass each role to the material. The mapped face samples foreground depth
toward the key at five offsets, each with four depth comparisons at most.
The projected reach increases as the key moves to the side.
The stronger of the local fringe and cast shadows wins. The edge receives a
warm diffuse response. The eye stays in the ordinary depth test.

Scena records the nearest surface behind the foreground. An intervening
ordinary surface blocks the iris. Near exposed eye pixels, Chroma reduces
front hair coverage by up to 60%, fading toward profile. Scena checks
the underlying detail at the pixel and samples visible detail in three
rings within 18 CSS pixels. Another visible detail can contribute.
Completely hidden areas away from a visible detail retain their coverage.
Multisample coverage can leave a fine pattern on small displays. Inspection
and picking retain the original coverage. The mask tracks the current pose
and camera. It cannot infer individual strands within one opaque draw.

## Screen effects

The smooth mesh normal orients the rim. A depth drop toward the projected
normal strengthens it on the back light's side. Where contact shadows apply,
the stronger of the shadow map and a short ray toward the key wins. This
avoids applying the same shadow twice. Ambient occlusion also attenuates
the rim and bounce.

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
soft inner line. Scena averages nearby crease strengths before compositing
so moving folds fade between pixels. Scena applies a minimum of one drawing-buffer pixel before taper. The outer
stroke mixes the frame colour with a pigment derived from base colour and skin fraction.
The stroke follows the perspective projection of the normal and fades
where its direction becomes unstable. Hair pigment varies less across sharp
texture changes. The profile preserves the authored mesh. It cannot round a polygonal silhouette.

Scena reuses visible depth. At the pinned revision each shaded pixel can read up to
12 depth samples for rim coverage and 48 for contacts. Each contact step
interpolates four comparisons. The 2048-square shadow map uses 16 hardware
comparison samples for a seven-texel tent filter. With non-casting draws,
each candidate contact can also read a caster mask. A non-caster contributes to
the silhouette and cannot cast a contact shadow. The outline uses a material
program in the existing outline pass. Hidden surfaces and off-screen occluders are absent
from the depth queries. Thin intersections can still shimmer or show bands at grazing angles.

## Scene lighting

Daylight and Indoor request Scena's `finish.smoothEdges`. At the pinned revision the filter
reads up to eight neighbours in the finish pass to soften jagged interior
edges. It preserves silhouette coverage and can soften isolated highlights.
Set `smoothEdges: false` on a copy of the finish settings to compare.
The inspection rooms keep their original finish.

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
| Daylight | +0.24 | 1.55 | 0.50 | 0.29 |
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

The synthetic test measures the width of each channel above half its peak
scattering contribution on a curved normal field. It subtracts the zero
response in linear light. A separate comparison checks how sharply the
same field changes on skin and cloth. The test also checks identical inputs
through the fit and part selectors, a zero skin mask, green-channel sensitivity,
explicit overrides, metallic texels, a black key, normal detail and unlit output.
A two-panel test checks directional fringe shading and eye visibility.
A frontal view reveals part of the iris. Profile and unlit controls stay
unchanged. A second check bounds the local slope and total variation
across a mapped cheek to distinguish a smooth fill from a second shadow.
A mapped iris test compares pupil and lower band brightness under a
blocked key. The local light test compares opposite receiver directions
at equal distances and checks the cutoff. The material sample test
disables rim light and contact shadows separately,
changes the camera and key light, then checks that restoring the scene restores every byte.
It cannot measure resemblance to a game.

## Game validation

A matched recording is optional. For a claim of exact agreement, match the effective
draw to its build, shader variant, pose, material constants, textures and samplers.
Check the camera and coverage before comparing the lighting, shadows, exposure and
finishing passes. Compare the same presented frame and report the first divergent pass.
Only report exact agreement for a matched frame with zero changed output pixels.
Keep recordings and game resources outside this repository.
