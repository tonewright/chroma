# Changelog

## Unreleased

- Measure interactive rendering separately from burst throughput with `npm run bench -- --interactive`.

- Add a repeatable, asset-free benchmark for layered character materials on Scena.

- Keep strand and weave highlights stable when a placement changes mesh units.
- Use emissive materials under scene-aware layers without sending undeclared room values.
- Expose `ChromaError.code` and concise JSON diagnostics for invalid material inputs.

- Adjust Daylight exposure, fill and bloom. Local spill now follows the
  receiving surface, and mapped eyes shade the pupil beneath reflections.

- Filter small eye reflections, deepen folds in satin and preserve the
  sky colour through bright hair. Use `values.core` on `WUWA.emissive`
  to add linear RGB light to a pale centre.

- Pick out a shadow-side cheek accent on blue contour maps under side
  lighting. Retain pigment on bright strands and strengthen the reflected
  strip across polished trim.

- Add optional satin and sheer fabric, metal trim and local light spill to
  classic bodies. Pass the returned `coverage` to Scena for sheer materials.
  Use `WUWA.emissive` for self-lit geometry. Adjust the reflected sky band on
  hair and the mapped face transition as the light turns.

- Preserve hair colour under broad reflections, increase the contrast of
  mapped nose shadows and brighten the lower iris in shade. These changes
  reuse the existing texture samples and render passes.

- Balance partial iris visibility under moving front hair, tint the lower
  iris with its pigment and return warm ground light to the shaded jaw.
- Light mapped hair across the fibres under a rear key and follow the
  shaded ridge of a mapped face with `faceContour`. Daylight and Indoor
  request interior edge smoothing from Scena 62e618b.
- Add tinted hair reflections and backlighting, plus a broader light response
  on fitted faces. Set `faceContour: "blue"` for a secondary shadow gradient
  in `faceDistance`. Scena 0fe2b83 smooths moving inner strokes.
- Set `fringe` on front hair with posed axes and pass the returned `screen`
  bindings to Scena for local shadows and partially visible irises. This
  requires Scena 9bf9e21 or a compatible revision.
- Add a broader strand highlight, warm facial shadow edges and perspective
  outlines with softer pigment changes across hair.

- Smooth banding in face distance maps and remove doubled shadows at the
  nose and mouth. Mapped hair receives softer contact shadows. Sky reflections
  remain visible on painted hair and irises when the key is blocked.
- Add optional iris detail and key reflections to eyes. Filter hair highlights
  along the strands and separate red painted accents from green reflectivity.
  Mapped faces receive skin-weighted fill under side lighting.

- Add optional face distance maps and posed head axes. Eyes retain the rounded
  response. Missing inputs leave existing face materials unchanged.
- Pin the preview to Scena's filtered contact and cast shadows for moving lights.

- Smooth classic skin shadow edges while preserving mapped highlights.
  Red light spreads farther than green and blue. Fully metallic texels no
  longer receive skin scattering.
- Daylight and Indoor use world-aligned sky and ground lighting, soft bloom
  and a filmic curve that retains colour in bright highlights.
- Add Daylight and Indoor to `WUWA.environments`. Each pairs camera-relative lights
  with exposure and colour balance. The three inspection rooms retain their order.
- Classic skin uses a mask-weighted shadow ramp, warm transition, reflected fill
  and two highlight widths. The mesh normal stabilises the light boundary while
  the normal map retains fine highlights.
- The fit selector rejects invalid constant channel bytes.
- The package entry point and the Gallery, Studio and Neutral room names are unchanged.
- Character materials use directional edge light, short contact shadows and local outline
  colours. `WUWA.outline` supplies the profile's width, taper and inner stroke mode.
- The character Gallery now uses a warm key, cool backlight and lighter bloom.
  Character bloom stays inside the silhouette. Outlines request 0.55 CSS pixels. Contact and ambient strengths are independent.
- The example renders skin and cloth samples in Gallery. Scena must provide both screen queries.
