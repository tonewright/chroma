# Changelog

## Unreleased

- Add optional masked fabric, pigmented hair and resting marks through `WUWA.details`.

## [0.3.1](https://github.com/tonewright/chroma/releases/tag/v0.3.1) · 2026-12-31

- `Sheets.irises` marks a Wuthering Waves eye whose base colour holds two irises, one a side. The eye reads its
  colour, and the pupil in `eyeDetail`, at the second UV set. See [eyes](docs/ACCURACY.md#eyes-and-hair).
  Eyes without it render as before.

## [0.3.0](https://github.com/tonewright/chroma/releases/tag/v0.3.0) · 2026-12-30

Wuthering Waves characters look closer to the game. Every preview changes, most of all in Daylight.

- **Daylight** aims at the game's noon. Lit colours show about as they are painted, brighter and less
  blue. It has a near-neutral backdrop and no tone curve, exposure, colour balance or bloom. Indoor
  and Neutral keep their light and finish.
- **Skin** is cream in the key and rose in shade, with a firmer edge and no gloss, on bodies and faces alike.
- **Hair** keeps its painted colour. Dark hair no longer turns silver, nor pale hair a stronger blue.
  It shows only the highlights painted for it, without strand gloss or light through it.
- **Rims** are faint, near white and on the side the key lights, in place of a bright band all around.
  The `ZZZ` rim is wider over skin, as in the game.

To update a host:

- A saved copy of a room's `scene` must drop `back_strength`, which Scena now rejects. `clamped` is new:
  1 without a tone curve and bloom, else 0, the default. `WUWA.emissive` now reads the scene too.
  Rooms from `WUWA.lighting` hold all of this.
- `WUWA` no longer reads `light.back`. Daylight's is near white, for props drawn with other shadings.
- Daylight's `finish` no longer sets `bloom` or `balance`.
- `Part.hairScattering` now tints what shaded hair returns of the key, with or without a highlight map.
  Its default is `[0.7, 0.7, 0.75]` in place of white. `SkinResponse.skinScattering` does the same for skin.
- In a hair `light` map, green now holds a lock in the light. It used to drive the gloss.

## [0.2.1](https://github.com/tonewright/chroma/releases/tag/v0.2.1) · 2026-12-30

- Keep painted highlights visible on pale Wuthering Waves hair by limiting the combined
  sky scattering. `Part.hairScattering` optionally scales that light in linear RGB.
  See [hair lighting](docs/ACCURACY.md#eyes-and-hair) for defaults and validation.

## [0.2.0](https://github.com/tonewright/chroma/releases/tag/v0.2.0) · 2026-12-30

- Add the [`ZZZ` profile](docs/ZZZ.md) for Zenless Zone Zero: five material slots with their own shadow
  colours, stepped highlights and painted reflections, faces lit by a distance map, eyes coloured
  by a palette, and Studio, Street and Neutral lighting. `Slots` takes a material's own numbers.
- Export `Profile`, the type `WUWA` and `ZZZ` both satisfy, for hosts that handle several games.
- Refuse invalid slot tables, matcaps and nose lines with `INVALID_SLOTS`, `INVALID_MATCAP` and `INVALID_NOSE`.
- `WUWA` renders as in 0.1.1. Its colour inputs now also refuse numbers too large for a 32-bit float.
  The shared Scena peer stays at 0.1.0.

## [0.1.1](https://github.com/tonewright/chroma/releases/tag/v0.1.1) · 2026-12-29

- `WUWA.lighting` now lists Daylight (default), Indoor and Neutral. All three keep
  their 0.1.0 lighting values. The shared Scena peer stays at 0.1.0.
- Build the picker directly from `WUWA.lighting`. Appending `WUWA.environments`
  would duplicate Daylight and Indoor. Both named entries still work.
- Migrate saved Gallery and Studio selections to Daylight. Preserve Indoor and Neutral
  by name. The generic `GALLERY` and `studio` exports remain available to other profiles.

## [0.1.0](https://github.com/tonewright/chroma/releases/tag/v0.1.0) · 2026-12-29

The first release brings character materials and lighting to Scena viewers.

### Installation

- Require [Scena 0.1.0](https://github.com/tonewright/scena/releases/tag/v0.1.0) as a shared peer.
  Install the [two browser packages](README.md#get-started) together.

### Materials and lighting

- Select materials with `WUWA.wornBy` or identify compatible classic skin with `classicBody`.
  Preserve the returned textures, values, coverage and screen role on each draw.
- Soften skin transitions with separate scattering widths for red, green and blue.
  Use `faceDistance` with head axes for painted shadows and `faceContour` for secondary details.
- Light hair along the strands, shade the face beneath a fringe and reveal partially
  covered irises. Use `eyeDetail` to shape reflections and the lower iris.
- Add satin, sheer fabric, metal trim and local light spill. Use `WUWA.emissive` for
  self-lit surfaces and `values.core` to brighten pale centres.
- Choose Gallery, Studio or Neutral for inspection. Daylight and Indoor combine directional
  fill with filmic highlights and bloom inside the silhouette.
- Reject invalid region selectors, shifts and tables with `ChromaError`. Short specular
  tables fill remaining slots with zero. A missing table preserves the default response.

### Verification

- Check the installed packages and README examples in an isolated application.
- Distinguish missing browser binaries and Linux libraries from other launch failures.
- Compare interactive frame timing and burst throughput on a [generated layered scene](bench/README.md).
