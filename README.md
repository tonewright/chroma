<h1 align="center">Chroma</h1>

<p align="center">Preview character materials under the same light in every editor.</p>

<p align="center">
  <a href="https://github.com/tonewright/chroma/actions/workflows/check.yml"><img src="https://github.com/tonewright/chroma/actions/workflows/check.yml/badge.svg?branch=main&amp;event=push" alt="Check Chroma"></a>
  <img src="https://img.shields.io/badge/WebGL-2-d9c08a?labelColor=161920" alt="WebGL 2">
  <img src="https://img.shields.io/badge/TypeScript-5.9-d9c08a?labelColor=161920" alt="TypeScript 5.9">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-GPL--3.0--or--later-d9c08a?labelColor=161920" alt="GPL-3.0-or-later"></a>
</p>

<p align="center">
  <a href="#get-started">Get started</a> ·
  <a href="#choose-a-material">Choose a material</a> ·
  <a href="docs/DESIGN.md">Design</a> ·
  <a href="docs/ACCURACY.md">Rendering accuracy</a> ·
  <a href="ROADMAP.md">Roadmap</a>
</p>

![An original blue-haired portrait with amber eyes, coloured outlines and shadows under the fringe](docs/images/rooms.png)

*The [Gallery example](examples/rooms.ts) uses Scena's generated portrait with Chroma's face, hair and body materials.*

Chroma is a TypeScript library for [Scena](https://github.com/tonewright/scena).
It chooses how each part of a character responds to light. You give it texture IDs
and material facts. It returns a shading, its bindings and a choice of lighting presets.

Ensemble and Timbre use the Wuthering Waves profile for character previews. The profile
covers classic and region-mapped bodies, faces, eyes and hair. It approximates the game's
appearance. It includes no game assets or recordings.

## Get started

Use Node.js 22.18 or later and Git. From a checkout, run the example with Chrome installed.

```sh
npm ci
npm test
npm run browser
npm run example
```

The example writes `docs/images/rooms.png`. It runs offline after installation.
For your application, pin Chroma to a Git revision and resolve its
`@tonewright/scena` peer to the same instance that creates the viewer.
Use [Scena cefedc8](https://github.com/tonewright/scena/tree/cefedc8364d624a549fbb199a84b5c7f01cdb39a)
or a compatible revision with silhouette and contact shadow queries. Earlier 0.1.x revisions lack these functions.
The [contributor guide](CONTRIBUTING.md) explains the development setup.

## Choose a material

Pass the texture IDs you uploaded to Scena. For a character with known part roles,
let the profile choose the shading.

```ts
import { WUWA } from "@tonewright/chroma";

const body = WUWA.wornBy({ kind: "Body", family: 0 }, { bump: "normal", light: "mask" });
const material = body.look.material({
  base: "colour",
  textures: body.textures,
  values: body.values,
});
const studio = WUWA.lighting[1];
const outline = { ...WUWA.outline, colour: [0.023, 0.012, 0.055] as const };
```

Register `WUWA.shadings` with the viewer. Pass the material on the draw and the room's
`light`, `scene` and `finish` on the frame. Set `outline` on the frame to use the profile's filtered
strokes. Its base colour is linear RGB. Choose Gallery, Studio or Neutral from `WUWA.lighting`.

When a fit has maps but lacks part metadata, use the conservative classic body selector.

```ts
import { classicBody } from "@tonewright/chroma";

const skin = classicBody({
  hasTangents: true,
  diffuse: "colour",
  normal: { id: "normal", blue: 43, alpha: 222 },
  light: { id: "mask", blue: 0 },
});
```

A channel value is its constant byte in the decoded top mip. Use `null` when it varies.
If the evidence is insufficient, `classicBody` returns `undefined`. Keep a plain
material available for that case.

## Take part

See [Contributing](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md)
and [security reporting](SECURITY.md). The [changelog](CHANGELOG.md) records visible changes.

## Licence

[GPL-3.0-or-later](LICENSE). See [Notices](NOTICES.md) for material origins and references.
