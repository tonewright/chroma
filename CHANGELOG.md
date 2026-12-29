# Changelog

## Unreleased

- `WUWA.lighting` now lists Daylight (default), Indoor and Neutral. Gallery and Studio
  leave the character picker. Replace saved indices with preset names and fall back to
  Daylight for retired choices. Use the list directly. Appending `WUWA.environments`
  would duplicate Daylight and Indoor.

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
