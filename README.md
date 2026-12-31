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
  <a href="#choose-lighting">Lighting</a> ·
  <a href="#performance">Performance</a> ·
  <a href="docs/DESIGN.md">Design</a> ·
  <a href="docs/ACCURACY.md">Rendering accuracy</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://github.com/tonewright/chroma/releases/download/v0.3.0/shorekeeper-still.webp">
    <img src="https://github.com/tonewright/chroma/releases/download/v0.3.0/shorekeeper.webp"
         width="1048" alt="Shorekeeper in a blue hood, with a luminous butterfly and light moving across the face">
  </picture>
</p>

<p align="center">
  <em>Shorekeeper from Wuthering Waves, rendered in Scena with Chroma's Daylight preset. The key moves, and bloom lights the butterfly.</em><br>
  <a href="NOTICES.md#documentation-artwork">Unofficial fan artwork · Character © Kuro Games</a>
</p>

Chroma selects materials and lighting for [Scena](https://github.com/tonewright/scena).
You supply decoded meshes, texture IDs and part descriptions. The `WUWA` profile
approximates *Wuthering Waves* materials, including painted face shadows, hair highlights
and eyes visible through a fringe. The `ZZZ` profile does the same for *Zenless Zone Zero*,
with its banded shadows, painted reflections and stepped highlights.

Use Chroma where you know the texture layout. Keep Scena’s `plain` shading for other parts.
Both can appear in the same frame. Chroma does not load models or infer arbitrary texture layouts.

## Get started

Use Node.js 22.18 or later, Git and a bundler such as [Vite](https://vite.dev).
Install both browser packages from their GitHub tags.

```sh
npm install "github:tonewright/scena#v0.1.0" "github:tonewright/chroma#v0.3.1"
```

Chroma and your application must share one Scena module. If you already use Scena 0.1.0,
run `npm install "github:tonewright/chroma#v0.3.1"`. Commit your lockfile to keep both revisions fixed.

npm builds the packages during installation. If your project disables install scripts,
use the prebuilt archives from [Scena](https://github.com/tonewright/scena/releases/tag/v0.1.0)
and [Chroma](https://github.com/tonewright/chroma/releases/tag/v0.3.1).

To try Chroma without a model, [set up a checkout](CONTRIBUTING.md#build-locally)
and run `npm run example`. The [example](examples/rooms.ts) renders generated skin and cloth.

## Choose a material

This example draws a character and a plain prop in one viewer. The application
supplies decoded meshes, a colour texture and a camera. Register the shadings once
and reuse materials while their inputs stay the same.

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

Call `viewer.dispose()` when the preview closes. For interactive updates, register a
frame source with `viewer.frames()` and call `viewer.changed()` after an edit.
Rebuild bindings when their inputs change, including posed head axes and light positions.

Pass uploaded texture IDs as the second argument to `wornBy`, for example
`{ bump: "normal", light: "mask" }`. Use sRGB for base colour and linear sampling for
data maps. Pass all returned bindings to `look.material`, including `coverage` and `screen`.

<details>
<summary><strong>Clothing and emission</strong> · Draw sheer fabric and an emissive ornament</summary>

For classic clothing, `sheet: 3` means normal-map blue marks metal and alpha gives
roughness. Use `"sheer"` only if base alpha represents opacity. The examples below
assume you have already uploaded the named textures.

```ts
const veil = WUWA.wornBy({ kind: "Body", fabric: "sheer", sheet: 3 }, { bump: "weave" });
const sheer = veil.look.material({
  base: "veil", coverage: veil.coverage, textures: veil.textures, values: veil.values,
});
const ornament = WUWA.emissive.material({
  base: "emission", coverage: "blend", colour: [0.35, 1.8, 3.2],
});
```

For a separate linear opacity map, register `...WUWA.details.shadings` beside
`...WUWA.shadings` when creating the viewer. This example uses the alpha channel
of `"lace-mask"` for coverage and keeps the base texture's colour.

```ts
const lace = WUWA.details.maskedBody(
  { base: "lace", textures: veil.textures, values: veil.values },
  { texture: "lace-mask", density: 0.7, edge: 0.5 },
);
```

See [optional surface details](docs/DESIGN.md#optional-surface-details) for
the mask ranges, pigmented hair and resting marks.

See [fabric and emission](docs/ACCURACY.md#fabric-and-emission) for local
light spill, coordinate conventions and coverage limits.

</details>

<details>
<summary><strong>Faces, eyes and hair</strong> · Keep the iris visible through a fringe</summary>

For [painted shadows](docs/ACCURACY.md#face-shadows), supply posed head axes in mesh
space and a linear distance map. If either is missing, the face uses the fitted sphere or surface normal.

```ts
const face = WUWA.wornBy(
  { kind: "Face", head: { forward: [0, -1, 0], right: [-1, 0, 0] } },
  { faceDistance: "cheeks" },
);
```

Add `faceContour: "blue"` alongside `faceDistance` only if blue contains a second
gradient for small features. Use separate linear maps for [iris detail and hair
highlights](docs/ACCURACY.md#eyes-and-hair).

```ts
const eye = WUWA.wornBy({ kind: "Eye" }, { eyeDetail: "iris" });
const fringe = WUWA.wornBy(
  {
    kind: "Hair", fringe: true, head: { forward: [0, -1, 0], right: [-1, 0, 0] },
    hairScattering: [0.6, 0.7, 0.9],
  },
  { light: "highlights" },
);
const { look, ...bindings } = fringe;
const locks = look.material({ base: "hairColour", ...bindings });
const iris = eye.look.material({
  base: "eyeColour", screen: eye.screen, textures: eye.textures, values: eye.values,
});
```

`hairScattering` tints shaded hair. Pass the hair material’s linear RGB scattering fractions when
you have them. [Hair lighting](docs/ACCURACY.md#eyes-and-hair) describes the limits and default.

Mark only the front hair as `fringe` and update its axes with the face. Keep opaque
hair solid unless the source uses alpha for coverage. For the lower iris reflection,
the first UV set should run downward from the upper lid. If one sheet holds both irises,
pass it as [`irises`](docs/ACCURACY.md#eyes-and-hair) too.

</details>

<details>
<summary><strong>Body maps</strong> · Check a texture layout with classicBody</summary>

For a body with an ID texture, use [region maps](docs/DESIGN.md#region-maps).
If part metadata is missing, `classicBody` can check for a compatible classic layout.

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

</details>

### Zenless Zone Zero

Register `ZZZ.shadings` and bind each part with `ZZZ.wornBy`. The textures alone give a
neutral look. The material's own numbers, passed as `slots`, bring its shadow colours,
highlights and reflections. See [the ZZZ profile](docs/ZZZ.md) for the maps, the numbers
and the mesh conventions.

<details>
<summary><strong>Jacket material</strong> · Bind the colour, normal, light and area maps</summary>

```ts
import { ZZZ } from "@tonewright/chroma";

const jacket = ZZZ.wornBy(
  { kind: "Body", coded: true, slots: { skin: 0, shadow: [[0.88, 0.78, 0.78], [0.71, 0.55, 0.38]], size: [1, 15] } },
  { bump: "jacketN", light: "jacketM", areas: "jacketA" },
);
const { look: shell, ...worn } = jacket;
const leather = shell.material({ base: "jacketD", ...worn });
```

</details>

Light it with `ZZZ.lighting`. The first entry, **Studio**, follows the game's agent screen. **Street** has a warm
side light and **Neutral** an even one. Outline everything but the eyes with `ZZZ.outline`.

## Choose lighting

Use `WUWA.lighting` directly for a picker. The first entry, **Daylight**, is the default and
aims at the game's noon.
Choose **Indoor** for warm side lighting or **Neutral** for even lighting during inspection.
If you used 0.1.0, remove any code that appends `WUWA.environments`. Its two entries are already in the list.
Switch `light`, `scene` and `finish` together. See [scene lighting](docs/ACCURACY.md#scene-lighting).

For filtered outlines, set `outline: { ...WUWA.outline, colour: [0.023, 0.012, 0.055] }`
on the frame. The colour is linear RGB.

## Performance

Use the [layered character benchmark](bench/README.md) to measure the cost of showing eyes
through a fringe. Compare `daylight` with `unmarked` to isolate the screen roles. The `plain`
case changes the materials and textures as well.

After [building locally](CONTRIBUTING.md#build-locally), run the replay with
`npm run bench:check`. It checks that switching back to Daylight restores the original pixels.
For frame timing on your GPU, follow the [hardware setup](bench/README.md) and run
`npm run bench -- --interactive`.

## Project

[Benchmark](bench/README.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) ·
[Code of conduct](https://github.com/tonewright/.github/blob/main/CODE_OF_CONDUCT.md) · [Security](SECURITY.md)

Chroma’s code is [GPL-3.0-or-later](LICENSE). See [Notices](NOTICES.md) for artwork and references.
