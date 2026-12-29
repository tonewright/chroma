import { orbit, Viewer } from "@tonewright/scena";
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
    texture("mask", [249, 0, 0, 255]);
    texture("bump", [142, 135, 43, 222]);
    const fit = classicBody({
      hasTangents: true, diffuse: "colour",
      normal: { id: "bump", blue: 43, alpha: 222 }, light: { id: "mask", blue: 0 },
    });
    if (!fit) throw Error("Classic maps rejected");
    const box = viewer.box("panel")!;
    const camera = orbit.camera(orbit.facing(orbit.frame(box, canvas), orbit.FRONT), 1, box);
    await viewer.ready();
    async function render(room: Lighting, response?: SkinResponse, useFit = false) {
      const { look, textures, values } = wornBy({ kind: "Body", response }, { light: "mask", bump: "bump" });
      const { light, scene, finish } = room;
      const material = useFit ? fit! : look.material({ values, textures, base: "colour" });
      const draw = { camera, light, scene, finish, draws: [{ mesh: "panel", material }] };
      if (!viewer.draw(draw)) throw Error("Incomplete material or frame");
      const frame = await viewer.capture();
      if (!frame || frame.width !== 192 || frame.height !== 192) throw Error("Unexpected image size");
      return frame.data;
    }
    const colours = [];
    for (const room of WUWA.lighting) colours.push((await render(room)).reduce((a,b) => a+b, 0));
    const a = await render(WUWA.lighting[1]);
    const fromFit = await render(WUWA.lighting[1], undefined, true);
    const b = await render(WUWA.lighting[1], {
      source: "mask", least: 0, scattering: [0, 0, 0], skinScattering: [0, 0, 0],
    });
    return { colours, identical: fromFit.every((v, i) => v === a[i]), count: a.filter((v,i) => i%4===3 && v>0).length,
      changed: b.filter((v,i) => v !== a[i]).length, glError: canvas.getContext("webgl2")!.getError() };
  } finally { viewer.dispose(); }
}
Object.assign(window, { result: draw() });
