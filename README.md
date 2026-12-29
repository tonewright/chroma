<h1 align="center">Chroma</h1>

<p align="center">Character materials and lighting for Scena viewers.</p>

<p align="center">
  <a href="https://github.com/tonewright/chroma/actions/workflows/check.yml"><img src="https://github.com/tonewright/chroma/actions/workflows/check.yml/badge.svg?branch=main&amp;event=push" alt="Check Chroma"></a>
  <img src="https://img.shields.io/badge/WebGL-2-d9c08a?labelColor=161920" alt="WebGL 2">
  <img src="https://img.shields.io/badge/TypeScript-7.1-d9c08a?labelColor=161920" alt="TypeScript 7.1">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-GPL--3.0--or--later-d9c08a?labelColor=161920" alt="GPL-3.0-or-later"></a>
</p>

<p align="center">
  <a href="#get-started">Get started</a> ·
  <a href="#choose-a-material">Choose a material</a> ·
  <a href="docs/DESIGN.md">Design</a> ·
  <a href="docs/ACCURACY.md">Rendering accuracy</a> ·
  <a href="ROADMAP.md">Roadmap</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/tonewright/chroma/releases/download/v0.1.0/shorekeeper-still.webp">
    <img src="https://github.com/tonewright/chroma/releases/download/v0.1.0/shorekeeper.webp"
         width="1048" alt="Shorekeeper in a blue hood, with a luminous butterfly and highlights in her hair and eyes">
  </picture>
</p>

<p align="center">
  <em>Shorekeeper from Wuthering Waves, rendered in Scena with Chroma's Daylight preset.</em><br>
  <a href="NOTICES.md#documentation-artwork">Unofficial fan artwork · Character © Kuro Games</a>
</p>

Chroma is a TypeScript library of character materials and lighting for
[Scena](https://github.com/tonewright/scena). It lets a viewer render a face with painted
shadows, light hair differently from satin, or reveal eyes behind a fringe.
You supply the mesh, texture IDs and part descriptions. Chroma selects the shading
and its inputs. Scena draws the result.

## How it fits into a viewer

**Keep your Scena viewer.** Use Chroma in place of Scena's `plain` material on the
parts you want to shade. Both can appear in the same frame.

| What you have | What to use |
| --- | --- |
| A mesh and a colour texture | Scena's `plain` shading is enough for a basic preview. |
| Known character parts and compatible texture channels | Ask Chroma for the material for each part. |
| A mix of known and unknown parts | Register both shadings and keep `plain` as a fallback. |

Any application that uses Scena can use Chroma. No editor, account or game installation
is required. The current profile, `WUWA`, approximates Wuthering Waves materials.
Its map conventions matter even when the mesh comes from another source. Chroma
doesn't load assets or automatically identify the channels in an arbitrary model.

## Get started

Use Node.js 22.18 or later, Git and a bundler such as [Vite](https://vite.dev).
Install both browser packages from their GitHub tags.

```sh
npm install "github:tonewright/scena#v0.1.0" "github:tonewright/chroma#v0.1.0"
```

Chroma shares the Scena instance that creates your viewer. If you already use Scena 0.1.0,
run `npm install "github:tonewright/chroma#v0.1.0"`. Commit your lockfile to keep both revisions fixed.

npm builds the packages during installation. If your project disables install scripts,
use the prebuilt archives from [Scena](https://github.com/tonewright/scena/releases/tag/v0.1.0)
and [Chroma](https://github.com/tonewright/chroma/releases/tag/v0.1.0).

To try the [example](examples/rooms.ts) from a checkout, see the [contributor guide](CONTRIBUTING.md#build-locally).
It draws generated skin and cloth in three environments without requiring a model.

## Choose a material

This example draws a character and a plain prop in one viewer. The application
supplies decoded meshes, a colour texture and a camera. Register both sets of
shadings once. Reuse the materials when the camera or pose changes.

```ts
import { Viewer, plain, type Frame, type Mesh, type Texture } from "@tonewright/scena";
import { WUWA } from "@tonewright/chroma";

async function preview(canvas: HTMLCanvasElement, body: Mesh, prop: Mesh,
                       colour: Texture, camera: Frame["camera"]) {
  const viewer = new Viewer(canvas, { shadings: [plain, ...WUWA.shadings] });
  try {
    viewer.mesh("body", body);
    viewer.mesh("prop", prop);
    viewer.texture("colour", colour);
    const { look, ...inputs } = WUWA.wornBy({ kind: "Body" }, {});
    const material = look.material({ base: "colour", ...inputs });
    const { light, scene, finish } = WUWA.environments.daylight;
    await viewer.ready();
    viewer.draw({
      camera, light, scene, finish,
      draws: [
        { mesh: "body", material },
        { mesh: "prop", material: plain.material() },
      ],
    });
    return viewer;
  } catch (error) {
    viewer.dispose();
    throw error;
  }
}
```

For live edits, register a frame source with `viewer.frames()` and call `viewer.changed()`
when inputs change. Scena combines multiple updates into one draw on the next animation
frame. Use `viewer.draw()` for an immediate draw, as in the example above.
Call `viewer.dispose()` when the preview closes. If you have a normal map and
a light mask, pass their uploaded IDs as the second argument to `wornBy`,
for example `{ bump: "normal", light: "mask" }`. Forward all returned bindings,
including any coverage or screen role. The following examples use additional
textures that the application has already uploaded.

For a body with an ID texture, see [region maps](docs/DESIGN.md#region-maps).

For a classic costume, opt into fabric highlights only when the material
roles are known. With `sheet: 3`, blue in the linear normal texture marks
metal trim and alpha gives roughness. Use `"sheer"` for a draw whose base
alpha is opacity. Pass the returned coverage to Scena.

```ts
const veil = WUWA.wornBy({ kind: "Body", fabric: "sheer", sheet: 3 }, { bump: "weave" });
const sheer = veil.look.material({
  base: "veil", coverage: veil.coverage, textures: veil.textures, values: veil.values,
});
const ornament = WUWA.emissive.material({
  base: "emission", coverage: "blend", colour: [0.35, 1.8, 3.2],
});
```

See [fabric and emission](docs/ACCURACY.md#fabric-and-emission) for local
light spill, coordinate conventions and coverage limits.

For filtered strokes, pass `outline: { ...WUWA.outline, colour: [0.023, 0.012, 0.055] }`
on the frame. The colour is linear RGB. Choose Gallery, Studio or Neutral from `WUWA.lighting`.
Gallery is the default. All three keep the rim light on the surface and omit the outer glow.

For a high outdoor key or warm side light, use `WUWA.environments.daylight` or
`WUWA.environments.indoor`. Each has the same `Lighting` shape as an inspection room.
These environments use sky and ground light, a filmic curve and soft bloom
inside the silhouette. Keep `light`, `scene` and `finish` together when switching.

For a face with [painted shadows](docs/ACCURACY.md#face-shadows), supply its current
head axes in mesh space and a linear distance map. The profile uses the fitted sphere
or the surface normal when either input is absent. Eyes use the separate iris input below.

```ts
const face = WUWA.wornBy(
  { kind: "Face", head: { forward: [0, -1, 0], right: [-1, 0, 0] } },
  { faceDistance: "cheeks" },
);
```

For a verified shadow and ridge gradient in blue, pass `faceContour: "blue"`
alongside `faceDistance`. Omit it for a single threshold.

Use [iris detail and hair highlights](docs/ACCURACY.md#eyes-and-hair) when
the host has identified the corresponding linear textures. Provide the fitted
sphere in mesh space if available. The eye falls back to rounded lighting when
the iris sheet is absent.

```ts
const eye = WUWA.wornBy({ kind: "Eye" }, { eyeDetail: "iris" });
const fringe = WUWA.wornBy(
  { kind: "Hair", fringe: true, head: { forward: [0, -1, 0], right: [-1, 0, 0] } },
  { light: "highlights", bump: "strands" },
);
const { look, ...bindings } = fringe;
const locks = look.material({ base: "hairColour", ...bindings });
const iris = eye.look.material({
  base: "eyeColour", screen: eye.screen, textures: eye.textures, values: eye.values,
});
```

Mark only the front hair draw as `fringe`. Update its axes with the face.
Forward the returned `screen` role on both draws. Scena uses these roles to
isolate the fringe shadow and find partially covered irises. Keep opaque
locks solid unless the source uses alpha for coverage. For the lower iris
reflection, the first UV set should run downward from the upper lid.
Other hair needs neither axes nor a role.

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

## Acknowledgments

[ZaneAtega's Three.js Anime Shader](https://github.com/ZaneAtega/Three-js-Anime-Shader)
was a visual and technical reference for Chroma's skin shading, rim lighting and
outlines. Its treatment of faces and hair also informs our
[portrait roadmap](ROADMAP.md#portrait-reference-checks).
See [Notices](NOTICES.md) for other rendering references.

## Take part

See [Contributing](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md)
and [security reporting](SECURITY.md). The [changelog](CHANGELOG.md) records visible changes.

## Licence

Chroma's code is [GPL-3.0-or-later](LICENSE). See [Notices](NOTICES.md) for artwork and references.
