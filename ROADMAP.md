# Roadmap

The first target is a consistent character preview on Windows and Linux. A reference
recording can establish how closely one scene matches a game. It is optional for authoring.

## M2c.2 · Character previews

| Stage | Scope | How to check it |
| --- | --- | --- |
| 2a · Shared materials · Built | One part selector, classic fit adapter and three rooms | Compare bindings and rendered bytes for identical inputs |
| 2b · Classic skin · In progress | Separate form and normal detail, use the mask to shape the shadow ramp, add warm scattering and skin highlights | Check the same arm, hand and knee at two distances in Gallery, Studio and Neutral. Check neutral masks and unlit views separately |
| 2c · Screen-space effects · In review | Use directional rim light, contact shadows and filtered outlines | Inspect fixed views of the F5 fit and move the light and camera around the generated portrait. Check for broken lines on the fingers and shadow bands under the fringe |
| 2d · Scene lighting | Develop daylight and indoor environments with exposure and colour grading | Compare several directions and intensities. Keep inspection rooms repeatable |
| 2e · Other surfaces | Refine faces, eyes, hair, cloth, metal and transparent layers | Compare material transitions and layered outfits in motion |

Changli's Foundation 01 F5 fit is the first private review case. Repeat the checks with
a second compatible fit and a physical GPU on each platform before generalising the result.
Public tests use procedural surfaces and textures.

## M2c.3 · Optional game validation

[Match a reference frame](docs/ACCURACY.md#game-validation) when a host can supply the
effective draw, lighting and final frame. Keep recordings in the host. Distinguish the
first divergent pass from the final image difference. Report the game build, scene and
platforms checked. Only a verified match can support a claim of exact parity.
