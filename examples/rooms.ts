import { GLTF, orbit, Viewer, type Frame, type Mesh, type Vec3 } from "@tonewright/scena";
import { WUWA, type Lighting } from "../dist/index.js";

// Two overlapping surfaces give the rim a free edge and the contact shadow a nearby occluder.
function sphere(cx: number, cz: number): Mesh {
  const rings = 48, slices = rings * 2;
  const positions = [], normals = [], indices = [];
  for (let row = 0; row <= rings; row++) {
    const latitude = (row / rings - 0.5) * Math.PI;
    const radius = Math.cos(latitude), y = Math.sin(latitude);
    for (let column = 0; column < slices; column++) {
      const angle = column / slices * Math.PI * 2;
      const x = radius * Math.sin(angle), z = radius * Math.cos(angle);
      positions.push(cx + x, y, cz + z);
      normals.push(Math.round(127 * x), Math.round(127 * y), Math.round(127 * z), 0);
      if (row === 0) continue;
      const a = (row - 1) * slices + column, b = (row - 1) * slices + (column + 1) % slices;
      if (row > 1) indices.push(a, b, a + slices);
      if (row < rings) indices.push(b, b + slices, a + slices);
    }
  }
  return { space: GLTF, positions: new Float32Array(positions), normals: new Int8Array(normals),
    indices: new Uint32Array(indices) };
}

async function preview() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 640;
  document.body.append(canvas);
  const viewer = new Viewer(canvas, { shadings: WUWA.shadings, scale: 1 });
  function sample(name: string, mesh: Mesh, colour: Vec3, mask: number[]) {
    viewer.mesh(name, mesh);
    viewer.texture(name, { format: "rgba8", width: 1, height: 1, srgb: false, data: new Uint8Array(mask) });
    const { look, textures, values } = WUWA.wornBy({ kind: "Body" }, { light: name });
    return { mesh: name, material: look.material({ colour, textures, values }) };
  }
  const draws = [
    sample("skin", sphere(-0.88, 0.44), [1, 0.58, 0.48], [255, 104, 0, 255]),
    sample("cloth", sphere(0.88, -0.44), [0.2, 0.32, 0.65], [0, 0, 0, 255]),
  ];
  const box = viewer.box(...draws.map(d => d.mesh))!;
  await viewer.ready();
  function draw(room: Lighting, turn = 0, light = room.light) {
    const camera = orbit.camera({
      ...orbit.frame(box, canvas), azimuth: orbit.FRONT + turn, elevation: 0.08,
    }, canvas.width / canvas.height, box);
    const frame: Frame = { camera, light, scene: room.scene, draws,
      finish: room.finish, outline: { ...WUWA.outline, colour: [0.023, 0.012, 0.055] } };
    if (!viewer.draw(frame)) throw Error("Incomplete frame");
  }
  window.addEventListener("pagehide", () => viewer.dispose(), { once: true });
  draw(WUWA.lighting[0]);
  return { draw, rooms: WUWA.lighting, environments: WUWA.environments, capture: () => viewer.capture() };
}

Object.assign(window, { preview: preview() });
