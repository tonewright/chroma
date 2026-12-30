# The ZZZ profile

`ZZZ` approximates *Zenless Zone Zero* characters. Start with the
[README example](../README.md#zenless-zone-zero). Upload the base colour, palette and
matcaps as sRGB and every other map as linear.

## Maps

| `sheets` | Usual suffix | Red | Green | Blue | Alpha |
| --- | --- | --- | --- | --- | --- |
| `bump` | `_N` | Tangent X | Tangent Y | Shift of the shadow edge, neutral at 0.5 | |
| `light` | `_M` | Slot, in five equal bands from 4 at zero to 0 at one | Metal | Highlight mask | |
| `areas` | `_A` | Opacity of front hair, or depth of a refracted matcap | Smoothness | Mask of matcaps and glow | |
| `faceDistance` | `_Lightmap` | Angle of the key, over 180° | Softness of that edge | Cheek light | Share of the map |

`base` binds the colour a second time, for the inside of a double-sided part or a nose line.
A face or eye reads `faceDistance` only with `head`.
`palette` is the 16 × 16 eye palette. `matcaps` holds up to five reflections.

## Slots

A material divides its texture into five slots, and keeps their numbers outside the textures.
Pass what you have as [`Slots`](../src/zzz/slots.ts). Convert shadow, shallow, rim, line and matcap
tint colours to linear light first. Missing entries take a default, and without `skin` the shader estimates it from the
base colour. The defaults are chosen by eye.

| Field | Material property |
| --- | --- |
| `skin` | `_SkinMatId`, with `null` for 5 |
| `shadow`, `shallow` | `_ShadowColor`, `_ShallowColor` |
| `line`, `rim`, `specular` | `_OutlineColor`, `_RimGlowLightColor`, `_SpecularColor` |
| `softness`, `range` | `_AlbedoSmoothness`, `_SpecularRange` |
| `size` | `_ToonSpecular` × `_ModelSize` × 100 |
| `shaped` | `_ShapeSoftness` where `_HighlightShape` is on, else 0 |
| `metallic`, `smoothness`, `shine` | `_Metallic`, `_Glossiness`, `_SpecIntensity` |
| `emission` | `_EmissionColor` where `_Emission` is on |
| `masked` | `_UseMatCapMask` |
| `matcaps` | `_MatCapTexID`, `_MatCapColorTint`, `_MatCapColorBurst`, `_MatCapAlphaBurst`, `_MatCapBlendMode`, `_RefractParam` |

`_MatCapTexID` picks a texture from 0. When all five are 100, each slot uses its own texture. When only some
are, those slots have none.

A face has three slots, of which the first is skin. Eyes, brows and lashes use the first slot only.
Where a material has a masked matcap and a glow, they share the mask: the matcap below 0.2 and the glow above.

## Meshes

Set `coded` only for a mesh with the game's vertex colours and second UV set.

| Channel | Body and hair | Face and eyes |
| --- | --- | --- |
| Red | Outline width | Outline width. On eyes, the palette entry |
| Blue | Bit 5 marks hair | Bits 0 and 1 pick a face's slot. Bit 4 opens the face map |
| Alpha | How far a high key shades undersides | From 0.5, not skin |

Draw eyes with `outline: false`, as their red is not a width.

`uvs2` is the game's fourth UV set. On a double-sided part it places the inside. On a face or eye it holds two
shadow angles, one for each side, where bit 4 is clear. Unity stores V upward, so flip V when the first image row
is the top, but never those angles. Check the winding first: with it reversed, a coat shows its lining and shades from behind.

`head` follows [the same rules](ACCURACY.md#face-shadows) as in `WUWA`: `right` is toward the character's right
ear, whichever axis that is in the mesh. `nose` takes `_NoseLineHoriDisp` as `level` and `_NoseLineLkDnDisp` as `below`.

## Lighting

Studio points the key as the agent screen's materials state. Its strength, the ambient light, the rim and the bloom
are fitted by eye to captures. Shading ends in a nearly linear grade with a short shoulder, so the
rooms turn Scena's tone curve off. Mixing `ZZZ` with another profile in one frame leaves that profile ungraded.

The rim reaches two and a half CSS pixels over cloth, where it gathers on surfaces that face up, and
eight over skin. A face has none.

## Limits

- Normal maps keep their painted strength, without `_BumpScale`.
- Fog, dissolves, crystal, transmission, channel mixing and scrolling effects are left out.
- The fringe shadow comes from the depth on screen. The game draws a separate shadow mesh.
- The profile was compared by eye with captures of two characters. It claims no pixel equality.
