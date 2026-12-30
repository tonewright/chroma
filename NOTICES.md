# Notices

Chroma's code is distributed under [GPL-3.0-or-later](LICENSE). Its original character
recipes, part selection and lighting came from Tonewright's Overtone and Timbre
sources under the same licence. [Scena](https://github.com/tonewright/scena)
is supplied by the host.

## Documentation artwork

The [0.1.0 release](https://github.com/tonewright/chroma/releases/tag/v0.1.0)
hosts the animated previews separately from the browser package.

The README shows Shorekeeper from *Wuthering Waves*. The character design and
underlying game assets belong to Kuro Games. The animation and still are
independent fan artwork rendered with Chroma and Scena. Kuro Games has no
affiliation with this project. The code licence grants no rights to the character
or game assets. See [Kuro Games' fan-work guidelines](https://wutheringwaves.kurogames.com/p/en/produce.html).

The portrait uses the character's mesh, textures and retimed motion with custom
lighting and a separate butterfly effect. It illustrates the materials a host
can combine. The published examples use generated geometry and masks.

The [classic skin example](docs/ACCURACY.md#classic-skin) shows the Cadenza Body
hand with Illustrated skin. The Daylight animation and
Gallery still appear with permission.

## Rendering references

- [Three.js Anime Shader](https://github.com/ZaneAtega/Three-js-Anime-Shader)
  informed the skin, rim lighting, outlines, face and hair shading.
- [UE5 WuWa Shader](https://github.com/GachaWhisperer/ue5-wuwa-shader)
  documents the separation of character material families and rendering passes.
  The `WUWA` rim, skin and hair follow the behaviour and constants it describes in their own code.
- [WuWa lighting reconstruction](https://github.com/hou36692-bot/mingchao-lighting-reconstruction/blob/main/docs/architecture.md)
  describes comparing lighting stages and checking the limits of a reconstruction.

- [HoyoToon](https://github.com/Hoyotoon/HoyoToon),
  [Zenless Zone Zero MME](https://github.com/chris0214/Zenless-Zone-Zero-MME),
  [gmod-zzz-shader](https://github.com/iosis9/gmod-zzz-shader),
  [UE5 ZZZ Shader](https://github.com/GachaWhisperer/ue5-zzz-shader) and
  [Zenlight](https://github.com/Infused-Doggo/Zenlight)
  document how Zenless Zone Zero packs its maps and orders its lighting. The `ZZZ` profile
  follows the behaviour and constants they describe in its own code.

These projects informed the design. Chroma includes no source code from them.
Wuthering Waves, Zenless Zone Zero and character names identify supported inputs. This independent
project distributes no game shaders, source meshes, textures or motion data.
