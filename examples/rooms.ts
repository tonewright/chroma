import { orbit, Viewer } from "@tonewright/scena";
import { backdropCss, WUWA } from "../dist/index.js";

// A folded loop gives the same surface a lit face, a grazing edge and a cast shadow.
function loop() {
  const segments = 240;
  const sides = 48;
  const positions = [];
  const normals = [];
  const indices = [];
  const uvs = [];
  const turn = 2 * Math.PI;
  for (let ring = 0; ring < segments; ring++) {
    const t = turn * ring / segments;
    const c = Math.cos(t), s = Math.sin(t);
    const depth = 0.62 * Math.sin(2 * t);
    const slope = 1.24 * Math.cos(2 * t);
    const scale = 1 / Math.hypot(slope, 1);
    for (let side = 0; side < sides; side++) {
      const angle = turn * side / sides;
      const a = Math.cos(angle), b = Math.sin(angle) * scale;
      const x = c * a + s * slope * b;
      const y = b;
      const z = s * a - c * slope * b;
      const radius = 0.38;
      positions.push(c + radius * x, depth + radius * y, s + radius * z);
      normals.push(Math.round(127 * x), Math.round(127 * y), Math.round(127 * z), 0);
      uvs.push(ring / segments, side / sides);
      const next = ((ring + 1) % segments) * sides;
      const across = (side + 1) % sides;
      const start = ring * sides;
      indices.push(start + side, start + across, next + side, next + side, start + across, next + across);
    }
  }
  return {
    positions: Float32Array.from(positions), normals: Int8Array.from(normals),
    indices: Uint32Array.from(indices), uvs: Float32Array.from(uvs),
    space: { up: "+z", facing: "-y", winding: "ccw", hand: "right" } as const,
  };
}

async function draw(canvas: HTMLCanvasElement, room: typeof WUWA.lighting[number]) {
  const viewer = new Viewer(canvas, { shadings: [WUWA.body], scale: 1 });
  canvas.style.background = backdropCss(room);
  viewer.mesh("loop", loop());
  viewer.texture("mask", {
    format: "rgba8", width: 1, height: 1, srgb: false,
    data: new Uint8Array([255, 104, 0, 255]),
  });
  const part = WUWA.wornBy({ kind: "Body" }, { light: "mask" });
  const material = part.look.material({
    colour: [0.94, 0.42, 0.26], textures: part.textures, values: part.values,
  });
  const box = viewer.box("loop")!;
  const orbitState = orbit.facing(orbit.frame(box, canvas), orbit.FRONT);
  const camera = orbit.camera({ ...orbitState, azimuth: orbit.FRONT + 0.43, elevation: -0.46, distance: 0.83 }, 1, box);
  await viewer.ready();
  if (!viewer.draw({ ...room, camera, draws: [{ mesh: "loop", material }] })) throw Error("Incomplete frame");
  return () => viewer.dispose();
}

async function preview() {
  const dispose: Array<() => void> = [];
  for (const room of WUWA.lighting) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 420;
    canvas.setAttribute("aria-label", room.name);
    document.body.append(canvas);
    dispose.push(await draw(canvas, room));
  }
  window.addEventListener("pagehide", () => dispose.forEach(release => release()), { once: true });
}

Object.assign(window, { preview: preview() });
