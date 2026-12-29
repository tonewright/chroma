import { orbit, Viewer, type Material } from "@tonewright/scena";
import { classicBody, WUWA, wornBy, type Lighting, type SkinResponse } from "../dist/index.js";

async function draw() {
  const canvas = document.querySelector("canvas")!;
  const viewer = new Viewer(canvas, { shadings: WUWA.shadings, scale: 1 });
  try {
    viewer.mesh("panel", {
      positions: new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]),
      normals: new Int8Array([-120,-41,0,0, 120,-41,0,0, 120,-41,0,0, -120,-41,0,0]),
      tangents: new Int8Array([41,-120,0,127, 41,120,0,127, 41,120,0,127, 41,-120,0,127]),
      indices: new Uint32Array([0,1,2, 0,2,3]),
      uvs: new Float32Array([0,0, 1,0, 1,1, 0,1]),
      space: { up: "+z", facing: "-y", winding: "ccw", hand: "right" },
    });
    // A synthetic classic skin with a gently tilted tangent-space normal.
    const texture = (id: string, rgba: number[], srgb = false) =>
      viewer.texture(id, { format: "rgba8", width: 1, height: 1, srgb, data: new Uint8Array(rgba) });
    texture("colour", [179, 149, 124, 255], true);
    texture("mask", [249, 104, 0, 255]);
    texture("soft", [249, 255, 0, 255]);
    texture("cloth", [0, 0, 0, 255]);
    texture("clothGreen", [0, 255, 0, 255]);
    texture("flat", [128, 128, 43, 222]);
    texture("bump", [142, 135, 43, 222]);
    const fit = classicBody({
      hasTangents: true, diffuse: "colour",
      normal: { id: "bump", blue: 43, alpha: 222 }, light: { id: "mask", blue: 0 },
    });
    if (!fit) throw Error("Classic maps rejected");
    const box = viewer.box("panel")!;
    const camera = orbit.camera(orbit.facing(orbit.frame(box, canvas), orbit.FRONT), 1, box);
    await viewer.ready();
    function body(mask = "mask", response?: SkinResponse, bump = "bump") {
      const { look, textures, values } = wornBy({ kind: "Body", response }, { light: mask, bump });
      return look.material({ values, textures, base: "colour" });
    }

    async function render(room: Lighting, material: Material, show?: "unlit") {
      const { light, scene, finish } = room;
      const draw = { camera, light, scene, finish, show, draws: [{ mesh: "panel", material }] };
      if (!viewer.draw(draw)) throw Error("Incomplete material or frame");
      const frame = await viewer.capture();
      if (!frame || frame.width !== 192 || frame.height !== 192) throw Error("Unexpected image size");
      return frame.data;
    }
    const colours = [];
    for (const room of WUWA.lighting) colours.push((await render(room, body())).reduce((a, b) => a + b, 0));

    const studio = WUWA.lighting[1];
    const part = await render(studio, body());
    const changes = (left: typeof part, right: typeof part) => left.filter((v, i) => v !== right[i]).length;
    const zero: SkinResponse = { source: "mask", least: 0, scattering: [0, 0, 0], skinScattering: [0, 0, 0] };
    const muted = await render(studio, body("mask", zero));
    const cloth = await render(studio, body("cloth"));
    const unlit = await render(studio, body(), "unlit");
    const scenes = [];
    for (const room of Object.values(WUWA.environments)) {
      const first = await render(room, body());
      const { bloom } = room.finish;
      const plain = { ...room, finish: { tone: room.finish.tone, bloom } };
      const noGround: Lighting = { ...room, light: { ...room.light, ground: [0, 0, 0] } };
      const noFill: Lighting = {
        ...room, light: { ...room.light, fill: { ...room.light.fill, colour: [0, 0, 0] } },
      };
      scenes.push({
        ground: changes(first, await render(noGround, body())),
        fill: changes(first, await render(noFill, body())),
        tone: changes(first, await render({ ...room, finish: { ...room.finish, tone: true } }, body())),
        skin: changes(first, await render(plain, body())),
        cloth: changes(await render(room, body("cloth")), await render(plain, body("cloth"))),
        unlit: changes(unlit, await render(room, body(), "unlit")),
        replay: changes(first, await render(room, body())),
      });
    }
    return {
      scenes, colours,
      count: part.filter((v, i) => i % 4 === 3 && v > 0).length,
      fitDifferences: changes(part, await render(studio, fit)),
      scattering: changes(part, muted),
      greenOnSkin: changes(part, await render(studio, body("soft"))),
      greenOnCloth: changes(cloth, await render(studio, body("clothGreen"))),
      override: changes(cloth, await render(studio, body("mask", { ...zero, source: 0 }))),
      normalDetail: changes(part, await render(studio, body("mask", undefined, "flat"))),
      unlitDifferences: changes(unlit, await render(studio, body("cloth"), "unlit")),
      glError: canvas.getContext("webgl2")!.getError(),
    };
  } finally { viewer.dispose(); }
}
Object.assign(window, { result: draw() });
