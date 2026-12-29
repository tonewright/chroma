# Roadmap

The first target is a consistent character preview on Windows and Linux. A reference
recording can establish how closely one scene matches a game. It is optional for authoring.

## M2c.2 · Character previews

| Stage | Scope | How to check it |
| --- | --- | --- |
| 2a · Shared materials · Built | One part selector, classic fit adapter and three rooms | Compare bindings and rendered bytes for identical inputs |
| 2b · Classic skin · In progress | Separate form and normal detail, use the mask to shape the shadow ramp, add warm scattering and skin highlights | Check the same arm, hand and knee at two distances in Gallery, Studio and Neutral. Check neutral masks and unlit views separately |
| 2c · Screen-space effects · In review | Use directional rim light, contact shadows and filtered outlines | Inspect fixed views of the F5 fit for broken lines between fingers and shadow bands at the thumb. Vary the light and camera on the material samples and verify replay |
| 2d · Scene lighting | Develop daylight and indoor environments with exposure and colour grading | Compare several directions and intensities. Keep inspection rooms repeatable |
| 2e · Other surfaces | Refine faces, eyes, hair, cloth, metal and transparent layers | Compare material transitions and layered outfits in motion |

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

Chroma owns material inputs and the response to light. Scena owns reusable drawing
passes and their resources. The host supplies the mesh, maps and transforms. A body
fit alone cannot exercise face, eye or hair shading.

## M2c.3 · Optional game validation

[Match a reference frame](docs/ACCURACY.md#game-validation) when a host can supply the
effective draw, lighting and final frame. Keep recordings in the host. Distinguish the
first divergent pass from the final image difference. Report the game build, scene and
platforms checked. Only a verified match can support a claim of exact parity.
