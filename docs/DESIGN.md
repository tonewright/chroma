# How Chroma draws a part

## Boundaries

| Component | Responsibility |
| --- | --- |
| Host | Decode assets, identify parts and texture channels, upload resources and supply the camera and pose. |
| Chroma | Select a shading, bind the textures and values it needs, and provide lighting presets. |
| Scena | Manage GPU resources and draw the frame, including shadows, coverage, outlines and final colour. |

Chroma uses the [Scena 0.1.0 shading interface](https://github.com/tonewright/scena/blob/v0.1.0/docs/SHADINGS.md).
The host and Chroma must share one instance of the Scena module. Texture IDs belong to the viewer
that registered them.

## Material selection

`WUWA` and `ZZZ` are both a [`Profile`](../src/profile.ts): shadings to register, `wornBy`, an outline and lighting,
default first. A host that treats games alike can take a plain `Profile` for all but `wornBy`, whose part and
sheets belong to each game.

For Zenless Zone Zero, see [the ZZZ profile](ZZZ.md). The rest of this page covers `WUWA`.

Call [`WUWA.wornBy(part, sheets)`](../src/wuwa/profile.ts) with the part description and
uploaded texture IDs. Pass the base colour and all returned bindings to the selected shading
as in the [viewer example](../README.md#choose-a-material).

| Part | Selection |
| --- | --- |
| `Body` | Defaults to classic. Use `family: 1` or `mapped: true` for a region map, even while the texture is loading. |
| `Face` | Uses [painted shadows](ACCURACY.md#face-shadows) when both `head` and `faceDistance` are present. |
| `Eye` | Uses `eyeDetail` for iris shading and the `"detail"` screen role. `irises` marks a base colour that [holds two irises](ACCURACY.md#eyes-and-hair), and selects the eye shading by itself. With neither it shares the rounded face shading. |
| `Hair` | Always uses the hair family. `fringe: true` requires `head` and sets the `"foreground"` [screen role](ACCURACY.md#fringe-and-eye-visibility). |
| `null` | Family 2 selects hair. Other families follow the body selection rules. |

Only an explicit classic `Body` accepts `response`, `fabric` or `spill`.
Use [`classicBody`](../src/wuwa/fit.ts) when you lack part metadata. It requires tangents,
diffuse, normal and light textures, constant normal blue and alpha, and zero light-map blue.
It returns a ready material or `undefined`. A compatible channel layout alone cannot identify the original shader.

## Optional surface details

Register `WUWA.details.shadings` alongside `WUWA.shadings` when needed. The host
chooses the draws, compositing mode and inspection view. Chroma supplies the
same response in each viewer.

- Use `WUWA.details.maskedBody(surface, mask)` on a classic body and
  `maskedPlain(surface, mask)` for inspection. A `FabricMask` names a separate
  alpha texture in `texture`. The `density` fraction scales its alpha and the
  `edge` fraction increases optical depth at grazing angles. Both range from
  zero to one. Missing names raise `MISSING_FABRIC_MASK`. Invalid fractions
  raise `INVALID_FABRIC_MASK`. Omit base coverage when only the mask defines opacity.
- Pass hair bindings from `wornBy` to `WUWA.details.pigmentedHair.material` to
  attenuate highlights painted in light-map red. Green still controls the shadow edge.
  Hosts can opt in for dark hair with zero scattering. Without a light map there is
  no painted highlight to attenuate.
- Use `WUWA.details.mark.material` for resting ink. The effect atlas can supply
  coverage through its alpha channel. Its RGB channels remain available for inspection.

## Region maps

Pass `regions` on the part and the linear ID texture as `sheets.areas`. Setting `regions` alone
does not select the mapped family. Without the layout or the texture, the region tables have no effect.

1. Select an RGBA channel (0–3) with `decode.channel`. Multiply its normalised value by
   `decode.scale` and truncate. The scale must be nonnegative and below 2³¹ at GPU float precision.
   Apply the byte mask `decode.mask` to get the primary ID.
2. To select a second ID, shift the unmasked integer right by `decode.shift` (0–31).
   Use the result if it is positive and light-map channel `second` reaches 0.5.
   Set either `shift` or `second` to −1 to disable this step.
3. Set `skin` to the ordered lower and upper limits and the minimum skin fraction in [0, 1].
   Set `specular` to at most five finite, nonnegative strengths. The shader caps them at one.
   Missing slots contribute zero. A `null` table preserves the default response.

The [decoder](../src/wuwa/regions.ts) checks these values when binding a mapped body.

## Adding a game

1. Give the game a folder under `src`, with its shadings, rooms and part selection.
2. Type its profile as `Profile<Part, Sheets>` and export it from [`src/index.ts`](../src/index.ts).
3. Bind rooms with `bound` from [`lighting.ts`](../src/lighting.ts). Take head axes, the fitted sphere and the front hair
   check from [`head.ts`](../src/head.ts), and number checks from [`numbers.ts`](../src/numbers.ts).
4. Never import one game's folder from another. What two games share moves up to `src`.

## Lighting

Each [preset](../src/wuwa/rooms.ts) binds its light parameters to all participating shadings.
Reuse the preset across frames. Build the picker from `WUWA.lighting` and use the first entry
for the initial view and reset. Store selections by name so a change of order preserves them.

Scena applies the finish to the entire frame so outlines and reflections receive the same grading.
Use [`backdropCss(room)`](../src/lighting.ts) for the page behind the canvas.
The CSS background stays out of transparent captures.

## Handling invalid input

Catch [`ChromaError`](../src/error.ts) when binding a material. It extends `RangeError`.
Use `code` for recovery. For example, `MISSING_MASK` means `response.source` requests a
mask but no light map was supplied. JSON serialisation includes `level`, `source`, `code`
and `message`. Chroma leaves logging to the host.
