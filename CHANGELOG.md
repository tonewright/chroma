# Changelog

## Unreleased

- Light Daylight as the game's noon. Lit colours show about as they are painted, brighter and less blue
  than before. It no longer uses a tone curve, exposure, colour balance or bloom. Indoor and Neutral do not change.
- Draw Wuthering Waves hair in its painted colour, with two tones and only the highlights painted for it.
  Dark hair no longer turns silver and pale hair no longer turns a stronger blue. Strand gloss, the
  sky's extra return and light through the hair are gone, as the game has none of them.
- `Part.hairScattering` now tints what shaded hair returns of the key, with or without a highlight map.
  Its default is a cool grey in place of white. In the `light` map, green now holds a lock in the light.
- Light Wuthering Waves skin as the game does: cream in the key, rose in shade, a firmer edge and no gloss.
  Bodies and faces share the two tones. Skin had a pink light and a greyer shade.
- Replace the bright band around Wuthering Waves characters with a faint, near-white rim that favours
  the side the key lights. This changes all three rooms.
- The `WUWA` scene values drop `back_strength`, and `WUWA` no longer reads `light.back`.
- Give Daylight a near-neutral backdrop of the same brightness in place of a blue one.
- Widen the `ZZZ` rim over skin, where the game fades it across about eight pixels. Cloth keeps its width.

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
