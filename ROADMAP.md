# Roadmap

The first target is a consistent character preview on Windows and Linux. A reference
recording can establish how closely one scene matches a game. It is optional for authoring.

## M2c.2 · Character previews

| Stage | Scope | How to check it |
| --- | --- | --- |
| 2a · Shared materials · Built | One part selector, classic fit adapter and three rooms | Compare bindings and rendered bytes for identical inputs |
| 2b · Classic skin · In progress | Blend the cel band with a broader transition and use separate red, green and blue scattering widths. Moving key checked on one fit. Verify a second fit next | Check the hand, elbow and knee at two distances. Compare skin with zero masks, metal and unlit views |
| 2c · Screen-space effects · Built | Use directional rim light, contact shadows and filtered outlines | Inspect fixed views of the F5 fit for broken lines between fingers and shadow bands at the thumb. Vary the light and camera on the material samples and verify replay |
| 2d · Scene lighting · In progress | Daylight and Indoor combine filmic highlight roll-off, filtered bloom and directional indirect light. Studio and Daylight key sweeps checked. Verify moving cameras and a second fit next | Check peak detail, contact shading and shimmer from narrow highlights. Keep inspection rooms repeatable |
| 2e · Other surfaces · In progress | Checked fringe shading, partial iris visibility, hair lighting and perspective outlines under a moving key and camera. Compared hair transmission, face shadows and iris reflections on two heads under several light directions. Checked moving bangs, a skinned preview ornament, satin, metal trim and sheer fabric on the second head. Compared cheek accents, crown colour, trim reflections and a separate emitter mesh in motion. Verify emitter placement and light output, overlapping veils and bare-metal Linux | Compare material transitions and layered outfits in motion |

Changli's Foundation 01 F5 fit is the first private review case. Repeat the checks with
a second compatible fit and a physical GPU on each platform before generalising the result.
Public tests use procedural surfaces and textures.

### Portrait reference checks

Use a [stylised character renderer](https://github.com/ZaneAtega/Three-js-Anime-Shader#shader-features)
as a visual reference. Record the revision, camera, head transform, light direction,
texture roles and colour settings with each comparison. Test a fixed head with a
moving key light separately from a moving head with a fixed key.

1. Establish exposure, tone curve and bloom on the same input colours. Compare linear
   values before grading and displayed pixels after grading.
2. Check the face shadow boundary on both cheeks, the nose and the chin. Use a face
   distance map and head axes when available. Keep the rounded fallback for missing data.
3. Check iris depth and highlights through the fringe, then hair bands and shadows
   under headwear. Inspect each contribution before combining them.
4. Check line continuity, width and taper at several distances and render scales.
   Compare adjacent frames for flickering highlights, crawling lines and shadow steps.

The reference separates several effects that a single light preset cannot reproduce.

| Reference behaviour | Chroma and host inputs | Scena capability |
| --- | --- | --- |
| [Face lighting](https://github.com/ZaneAtega/Three-js-Anime-Shader/blob/9fbe00ebf16449e38cf55a1db37dca3fb1b2c879/shaders/fragmentShader.glsl#L458-L477) | Head axes in the light's coordinate space, mirrored face distance map, ear mask | Existing per-draw parameters and texture bindings |
| [Fringe and headwear shadows](https://github.com/ZaneAtega/Three-js-Anime-Shader/blob/9fbe00ebf16449e38cf55a1db37dca3fb1b2c879/src/helpers/depth-passes.js#L152-L220) | Identify the participating draws and how each surface responds | Cached foreground coverage in the relief pass |
| [Eye visibility](https://github.com/ZaneAtega/Three-js-Anime-Shader/blob/9fbe00ebf16449e38cf55a1db37dca3fb1b2c879/src/helpers/see-through-bangs.js#L59-L85) | Eye and eyebrow masks, view angle and part roles | Nearest detail mask and multisample coverage. Evaluate a separate colour target if coverage proves insufficient |
| [Hair bands](https://github.com/ZaneAtega/Three-js-Anime-Shader/blob/9fbe00ebf16449e38cf55a1db37dca3fb1b2c879/shaders/fragmentShader.glsl#L628-L687) | Strand coordinates, highlight masks, ramp and view direction | Existing textures and surface parameters where the texture budget permits |
| [Line weight](https://github.com/ZaneAtega/Three-js-Anime-Shader/blob/9fbe00ebf16449e38cf55a1db37dca3fb1b2c879/shaders/vertexShader.glsl#L101-L126) | Per-part colour, minimum width and distance response | Screen-space expansion, taper and antialiasing |

Chroma owns material inputs and the response to light. Scena owns reusable drawing
passes and their resources. The host supplies the mesh, maps and transforms. A body
fit alone cannot exercise face, eye or hair shading.

## M2c.3 · Optional game validation

[Match a reference frame](docs/ACCURACY.md#game-validation) when a host can supply the
effective draw, lighting and final frame. Keep recordings in the host. Distinguish the
first divergent pass from the final image difference. Report the game build, scene and
platforms checked. Only a verified match can support a claim of exact parity.
