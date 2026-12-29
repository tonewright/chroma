# Layered character benchmark

After [setup](../CONTRIBUTING.md#build-locally), run the benchmark from the repository root.
It generates the entire scene in memory.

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
| `plain` | Scena's plain shading with the same geometry, camera, lighting and finish as Daylight |
| `unmarked` | Chroma Daylight with foreground and detail tags removed |
| `daylight` | Full materials with fringe, eye detail and screen-space shadows |
| `indoor` | Same layered materials in Indoor lighting |

Compare `daylight` with `unmarked` to isolate the cost of screen roles. Comparing
`daylight` with `plain` also includes material and texture changes.

The runner checks that each control changes pixels, including a separate check with
only the eye roles removed. It restores Daylight after the controls and each timed
round. Every byte must match the initial capture on that backend.

## Measurements

The hardware run renders at 1200 × 900 with a pixel scale of 1.25. Each of four rounds
rotates the case order. Each case measures 48 frames apiece at rest, in orbit, with a pose
and under a moving key light. Each motion gets a priming draw outside the queries.
Captures and pixel comparisons happen outside the timed batches.

Burst mode measures throughput. Interactive mode waits for an animation callback
before each query and records the 47 intervals per batch in `refreshMs`. These
intervals can include missed refreshes. Neither mode measures presentation time.

A successful burst run replaces `local/bench/character-<platform>.json`. Interactive runs
write `local/bench/character-<platform>-interactive.json`. Keep a copy before switching revisions.
Each report includes the browser, renderer, workload size, GPU time per frame and
median and nearest-rank p95 by case and motion. Each batch reports mean submission
time per frame, including any wait for the driver. Compare the modes separately.
