# Working on Chroma

Chroma selects materials and lighting for a model viewer. Hosts pass texture IDs and
draw facts. Chroma returns descriptions that [Scena](https://github.com/tonewright/scena)
can draw. Read the [decision index](DECISIONS.md) and the existing implementation and
tests before changing a subject.

## Where a change belongs

| Subject | Owner |
| --- | --- |
| Asset decoding, file access, material evidence, texture upload and UI | Host |
| Character material rules, map interpretation, lighting presets and shader parameters | Chroma |
| Meshes, camera, coverage, GPU resources, shadow maps and post-processing | Scena |

Dependencies point from the host to Chroma and Scena, and from Chroma to Scena's public API.
Keep game details in the corresponding profile. A general renderer capability belongs in
Scena. Never read a sibling checkout at build time or duplicate a recipe in a host.
Keep host IDs, game build identifiers and filenames out of material selection.

## Code

- Keep one implementation per rule. Prefer a function to an interface with one use.
  Keep imports acyclic and files under 500 lines of code. Give each module one subject.
- Expose the public API through `src/index.ts`. Explain inputs, units, defaults and
  failure behaviour in caller terms. Private comments explain why a constraint exists.
- Name non-obvious constants or explain their units and purpose inline. Leave obvious arithmetic alone.
- Throw `ChromaError` with a stable code and short message for invalid inputs. Log once at the handling
  boundary as JSON with `level`, `source`, `code` and `message`. Omit payloads and stacks.
- Follow the surrounding formatting. Keep diffs focused and dependencies few.
- Treat frames, rooms, textures and bindings as immutable. Construct shadings and light
  tables once. Avoid per-frame work, synchronous GPU queries and redundant texture reads.
- Work in linear light. Document colour spaces, packed channels, coordinate conventions
  and fallbacks. Preserve explicit zero values. Keep a missing measurement distinct from
  a preview estimate. Avoid tuning by character name or a single screenshot.

## Verification

Run the [contributor checks](CONTRIBUTING.md#check-a-change). Start with a small failing
case. Test selection in TypeScript and visible behaviour in WebGL. Use generated fixtures.
For shading changes, compare identical geometry, camera and inputs on Windows and Linux.
Inspect shadow boundaries, silhouettes and highlights in more than one light. Check a
non-target material. Record changes in passes, samples and measured costs separately
from correctness. Identify the GPU or software renderer used and any untested target.

Review substantial changes for code, architecture, performance and documentation.
Read the diff after tests run. Explain the visible change and any remaining uncertainty.
A successful preview does not establish a match to a game frame.

## Documentation and releases

Write short, public-facing prose. Keep current behaviour in the owning document, future
work in [ROADMAP.md](ROADMAP.md) and decisions in [DECISIONS.md](DECISIONS.md).
Update examples and the changelog with changes to the public API or rendering.

Start with a clean topic branch or preserve existing work. Use a descriptive prefix such
as `feature/` or `bugfix/`. Use present-tense conventional commit subjects of at most
72 characters. Explain the choice and its limits in the body. Omit attribution trailers.
Keep private paths, game assets, shader dumps, models and private captures out of Git.
Document the source and rights of illustrations in [NOTICES](NOTICES.md). Keep the
Shorekeeper and Cadenza renders in the documentation and out of the browser package.
Keep tests and runnable examples self-contained. Leave
publication, visibility changes and releases to an explicit maintainer decision.
