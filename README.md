<h1 align="center">Chroma</h1>

<p align="center">Character materials and lighting for Ensemble and Timbre.</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-GPL--3.0--or--later-d9c08a?labelColor=161920" alt="Licence: GPL-3.0-or-later"></a>
  <img src="https://img.shields.io/badge/TypeScript-5.9-d9c08a?labelColor=161920" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/preview-WebGL%202-d9c08a?labelColor=161920" alt="Preview in WebGL 2">
</p>

<p align="center">
  <a href="#get-started">Get started</a> ·
  <a href="#look-around">Look around</a> ·
  <a href="docs/ACCURACY.md">Rendering accuracy</a> ·
  <a href="#take-part">Take part</a>
</p>

- Preview a Cadenza fit under the same Gallery, Studio and Neutral lights in both editors.
- Select a classic body, region-mapped body, face or hair material from draw metadata.
- Inspect how a measured skin response changes the boundary between light and shadow.

Chroma supplies material recipes to [Scena](https://github.com/tonewright/scena).
The same WebGL 2 shaders run in native Windows and Linux webviews.
The Wuthering Waves preview is approximate. No game files or character assets are included.

## Get started

Use Node.js 22.18 or later. Pin this package to a Git commit and supply
`@tonewright/scena` 0.1.x in the host. Imports must resolve to the host's Scena instance.

```ts
import { WUWA, classicBody } from "@tonewright/chroma";

const material = classicBody({
  hasTangents: true,
  diffuse: "colour",
  normal: { id: "normal", blue: 43, alpha: 222 },
  light: { id: "mask", blue: 0 },
});
const studio = WUWA.lighting.find(room => room.name === "Studio");
```

Use the IDs of textures already uploaded to the viewer. Pass null for a varying channel.
If the fit lacks sufficient evidence, the result is undefined. Keep a plain preview available.

## Look around

- [Fit selection](src/fit.ts) checks available channels and mesh attributes.
- [Part selection](src/profile.ts) binds named texture roles, regions and per-draw parameters.
- [Materials](src/wuwa.ts) describe the character's response to light.
- [Rooms](src/lighting.ts) set the lighting, backdrop and finishing pass.

## Take part

Run `npm ci`, `npm test` and `npm run browser` with Chrome installed.
The browser test draws a synthetic surface offline. See [Contributing](CONTRIBUTING.md).

## Licence

[GPL-3.0-or-later](LICENSE). See [Notices](NOTICES.md) for the origins of the materials.
