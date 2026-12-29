import { orbit, Viewer, type Frame, type Texture } from "@tonewright/scena";
import { portrait } from "@tonewright/scena/examples/portrait";
import { WUWA, type Lighting } from "../dist/index.js";

async function preview() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 640;
  document.body.append(canvas);
  const viewer = new Viewer(canvas, { shadings: WUWA.shadings, scale: 1 });
  const sheets = new Map<Texture, string>();
  function texture(paint: Texture) {
    const found = sheets.get(paint);
    if (found) return found;
    const name = "paint" + sheets.size;
    viewer.texture(name, paint);
    sheets.set(paint, name);
    return name;
  }
  const mask = (red: number, green: number) => texture({
    format: "rgba8", width: 1, height: 1, srgb: false, data: new Uint8Array([red, green, 0, 255]),
  });
  const skin = mask(255, 104), hair = mask(0, 45), cloth = mask(0, 0);
  const draws = portrait().map(({ kind, mesh, colour, paint }, index) => {
    const name = String(index);
    viewer.mesh(name, mesh);
    const part = WUWA.wornBy({ kind: kind === "hair" ? "Hair" : kind === "skin" && paint ? "Face" : "Body" },
      { light: kind === "skin" ? skin : kind === "hair" ? hair : cloth });
    const material = part.look.material({
      colour: kind === "skin" ? [1.32, 1.24, 1.37] : colour, textures: part.textures, values: part.values, base: paint && texture(paint),
    });
    return { mesh: name, material, outline: kind === "gem" || kind === "trim" ? false as const : undefined };
  });
  const box = viewer.box(...draws.map(d => d.mesh))!;
  await viewer.ready();
  function draw(room: Lighting, turn = 0, light = room.light) {
    const camera = orbit.camera({
      ...orbit.frame(box, canvas), target: [0, 0, -0.22], azimuth: orbit.FRONT + turn,
      elevation: 0, away: 4.12,
    }, canvas.width / canvas.height, box);
    const frame: Frame = { camera, light, scene: room.scene, draws,
      finish: room.finish, outline: { ...WUWA.outline, colour: [0.023, 0.012, 0.055] } };
    if (!viewer.draw(frame)) throw Error("Incomplete frame");
  }
  window.addEventListener("pagehide", () => viewer.dispose(), { once: true });
  draw(WUWA.lighting[0], 0.045);
  return { draw, rooms: WUWA.lighting, capture: () => viewer.capture() };
}

Object.assign(window, { preview: preview() });
