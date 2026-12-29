# How Chroma draws a part

## Handling invalid input

`wornBy` rejects invalid material combinations and measurements with `ChromaError`,
a `RangeError` with a stable `code`. Catch it when binding materials. For example,
`MISSING_MASK` means the skin response needs a light map. A host that needs a log
can serialize the error once to get `level`, `source`, `code` and `message`. Chroma
does no logging while selecting or drawing materials. `classicBody` still returns
`undefined` when the available evidence cannot identify a classic material.

## Boundaries

The host decodes a mesh and its textures, selects a profile and uploads the resources.
Chroma maps part facts to a material and named lighting values. Scena creates the WebGL
programs and draws the frame. The host can keep its own camera, selection and UI.

| Input | Interpretation | Owner |
| --- | --- | --- |
| Source assets, payloads, UVs and tangent availability | Decode and validate before upload | Host |
| Texture IDs, channel facts, part kind and region tables | Select a shading and bind its inputs | Chroma |
| Camera, light, mesh and material descriptions | Render shadows, surfaces, coverage, outlines and final colour | Scena |

Chroma has no application imports and creates no GPU objects in its library code.
Chroma uses the [Scena 0.1.0 shading interface](https://github.com/tonewright/scena/blob/v0.1.0/docs/SHADINGS.md).
Scena is a required peer. The host and Chroma must share one renderer instance.

## Material selection

The [public entry point](../src/index.ts) exposes the Wuthering Waves profile and rooms.
The game-specific code lives in [src/wuwa](../src/wuwa).

- [profile.ts](../src/wuwa/profile.ts) selects a shading. An explicit hair role takes
  precedence over a guess based on a light map. Mapped bodies use the region recipe,
  even while a table is missing.
- [face.ts](../src/wuwa/face.ts) validates the head axes and evaluates the face shadow
  threshold. Faces and eyes share a rounded fallback. Only a face binds the distance map.
- [eye.ts](../src/wuwa/eye.ts) shades an eye with an explicit iris texture.
  [hair.ts](../src/wuwa/hair.ts) interprets the hair sheet and the tangent frame.
  Both share the surface and lighting functions in the material recipes.
- [costume.ts](../src/wuwa/costume.ts) defines classic fabric highlights, trim,
  emissive surfaces and bounded light spill. The host supplies any effect geometry,
  its pose and the emitter position relative to each receiving mesh.
- [fit.ts](../src/wuwa/fit.ts) accepts a more limited input. It requires a tangent
  frame, three named textures, zero light-map blue and constant normal-map blue and alpha.
  This predicts a compatible layout. It cannot identify a shader permutation.
- [materials.ts](../src/wuwa/materials.ts) declares the Scena recipes and common lighting
  operations. [classic.ts](../src/wuwa/classic.ts) supplies only the classic body's extra
  surface facts and response. No character name or local texture enters the shader.

The host identifies a front hair draw and supplies posed axes. Chroma selects
the screen roles, strand lighting, fringe shadow and reveal amount. Scena owns
the depth queries, cached detail mask and multisample coverage. Pass through
the [screen roles](ACCURACY.md#fringe-and-eye-visibility) on the material.

A host supplies the base map and coverage policy. Use sRGB for base colour and linear
sampling for normal, mask and region data. Texture IDs refer to the current viewer.
A second application can supply different IDs for the same roles.

## Region maps

For a mapped body, pass `regions` and a linear ID texture as `areas`. The [region decoder](../src/wuwa/regions.ts)
validates the inputs before binding them. Without a layout or texture, default body lighting remains active.

- Choose an RGBA channel from 0 to 3. Multiply its normalised value by a nonnegative scale and truncate.
  The scale must fit a signed 32-bit integer after conversion to a GPU float. A byte mask selects the primary ID.
- A shift of 0 to 31 selects the upper ID. Use it when positive and the selected light map channel
  reaches 0.5. Set the shift or secondary channel to -1 to disable it.
- `skin` holds ordered lower and upper limits and the minimum fraction in [0, 1].
  `specular` holds up to five finite, nonnegative strengths. The shader caps them at one.
  Unspecified slots contribute zero. A null table leaves the original response intact.

Invalid inputs throw `INVALID_REGION_DECODE`, `INVALID_REGION_SKIN` or `INVALID_REGION_SPECULAR`.

## Lighting

[Rooms](../src/lighting.ts) describe the light, finish and background. The
[profile bindings](../src/wuwa/rooms.ts) associate every room with the parameters
each shading reads. Build these tables once. The host passes a room by reference and
can draw its sRGB backdrop behind the canvas. A captured transparent frame excludes
that backdrop.

The three inspection rooms have stable positions in `WUWA.lighting`. Named
environments live separately so hosts can opt in without changing picker entries or
saved room indices. Both use the same binding function. Their beams follow the
camera. In Daylight and Indoor the sky and ground follow world up, so rolling
the camera cannot swap light from above and below. Chroma sets the light
response, exposure, balance, tone curve and bloom. Scena applies the finish to
the complete frame. Applying them in individual materials would leave outlines and
reflections inconsistent.

Lighting is evaluated in linear space. Scena supplies the light directions, shadow
visibility and occlusion. The [edge response](../src/wuwa/edges.ts)
uses Scena's visible depth through two shading functions. Scena also filters inner
strokes. A host chooses the frame's base line colour, and Chroma tints the outer
line per surface. An application can omit the outline for inspection. See
[screen effects](ACCURACY.md#screen-effects).
