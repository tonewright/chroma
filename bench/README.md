# Layered character benchmark

Run from the [development checkout](../CONTRIBUTING.md). The benchmark builds a synthetic
character in memory. It uses Scena's public viewer and Chroma's compiled materials. No
external models, network requests or application integrations are needed.

| Command | Renderer | What it checks |
| --- | --- | --- |
| `npm run bench:check` | SwiftShader | Small offline replay for CI |
| `npm run bench` | Local GPU | Submit each 48-frame batch as fast as possible |
| `npm run bench -- --interactive` | Local GPU | Submit once per browser animation frame |

Install Chromium with `npx playwright-core install chromium` for hardware runs. Linux needs
an X11 display. A software fallback, missing timer or interrupted GPU clock fails the run.
Keep the machine on power, close competing GPU workloads and alternate revisions when
comparing results. Record the Chroma revision, Scena version, browser version and renderer.

## Workload

The mesh contains 38 draw ranges, 126,198 vertices and 237,120 triangles. Two bones move
the hair and sheer fabric. Eight generated texture sheets exercise face distance, eye
detail, hair highlights, skin, satin and trim. An emissive ornament lights the cloth.

| Case | What changes |
| --- | --- |
| `plain` | Scena's plain shading with the same geometry, camera, Daylight light and finish |
| `unmarked` | Chroma Daylight with foreground and detail tags removed |
| `daylight` | Full materials with fringe, eye detail and screen-space shadows |
| `indoor` | Same layered materials in Indoor lighting |

The two controls measure different work. Compare Daylight with unmarked to estimate the
cost of layer tags. Comparing Daylight with plain includes the material and texture changes.

Before timing, the runner checks that the character draws and that each control, including
removing only the eye tags, changes pixels. It restores Daylight after the controls and
after each timed round. Every byte must match the reference captured on that backend.
This checks replay stability within a run. Lighting accuracy needs separate visual review.

## Measurements

The hardware run renders at 1200 × 900 with a pixel scale of 1.25. Each of four rounds
rotates the case order. Each case measures 48 frames apiece at rest, in orbit, with a pose
and under a moving key light. Each motion gets a priming draw outside the queries.
Captures and pixel comparisons happen outside the timed batches.

Run both modes to distinguish queue pressure from the cost of drawing an interactive frame.
The interactive mode keeps the same scene, motions, timers and byte comparisons. It waits
for a browser animation callback **before** each query. It records the 47 intervals between
callback timestamps per batch in `refreshMs`. These can include missed refreshes. They
do not establish when the display presented the image. Report both modes separately.

A successful burst run replaces `local/bench/character-<platform>.json`. Interactive runs
write `local/bench/character-<platform>-interactive.json`. Keep a copy before switching revisions.
The report includes renderer, browser, workload size, per-frame GPU
milliseconds, median and nearest-rank p95 by case and motion. Each batch also includes
mean page submission time per frame. Submission can include driver backpressure. Neither
measurement includes presentation or establishes an interactive frame rate.
