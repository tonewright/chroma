import { orbit, plain, Viewer, type Draw, type Frame } from "@tonewright/scena";
import { WUWA } from "../../dist/index.js";
import { character } from "./geometry.js";
import { basic, materials, sheets } from "./materials.js";

const SCALE = 1.25; // Exercise fractional coverage at 1200 by 900 in the hardware run.
const MESH = "character";
const OUTLINE = { ...WUWA.outline, colour: [0.023, 0.012, 0.055] } as const;

export function scene(canvas: HTMLCanvasElement) {
  const { mesh, ranges } = character();
  const textures = sheets();
  const looks = materials();
  const draws = ranges.map(({ part, first, count }) => ({
    mesh: MESH, first, count, material: looks[part],
  }));
  const control = draws.map(draw => ({ ...draw, material: basic(draw.material) }));
  const unmarked = draws.map(draw => ({ ...draw, material: { ...draw.material, screen: undefined } }));
  const viewer = new Viewer(canvas, { shadings: [plain, ...WUWA.shadings], scale: SCALE });
  try {
    viewer.mesh(MESH, mesh);
    for (const [id, texture] of Object.entries(textures)) viewer.texture(id, texture);
    const box = viewer.box(MESH)!;
    const size = { width: canvas.clientWidth, height: canvas.clientHeight };
    const start = { ...orbit.frame(box, size), elevation: 0, distance: 0.88 };
    const camera = (angle: number) => orbit.camera(orbit.turn(start, angle, 0), size.width / size.height, box);
    const { daylight, indoor } = WUWA.environments;
    const view = camera(0);
    const frame = (items: Draw[], room = daylight): Frame => ({
      draws: items, camera: view, outline: OUTLINE, light: room.light, finish: room.finish, scene: room.scene,
    });
    const cases = {
      plain: frame(control), unmarked: frame(unmarked), daylight: frame(draws), indoor: frame(draws, indoor),
    };
    const stats = {
      vertices: mesh.positions.length / 3, triangles: mesh.indices.length / 3, draws: draws.length,
      textureBytes: Object.values(textures).reduce((sum, sheet) => sum + sheet.data.byteLength, 0),
    };
    const hidden = frame(draws.map(draw => draw.material.screen === "detail"
      ? { ...draw, material: { ...draw.material, screen: undefined } }
      : draw));
    return { viewer, cases, stats, camera, hidden };
  } catch (error) {
    viewer.dispose();
    throw error;
  }
}

// The first bone anchors the roots. Rotate the tips about the top of the head.
function sway(angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle), pivot = 1.1;
  return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, c,-s,0,pivot*s, s,c,0,pivot*(1-c), 0,0,1,0]);
}

export function sequence(frame: Frame, camera: (angle: number) => Frame["camera"], count: number) {
  const phases = Array.from({ length: count }, (_, i) => Math.sin(2 * Math.PI * (i + 1) / count));
  return {
    still: phases.map(() => frame),
    orbit: phases.map(t => ({ ...frame, camera: camera(0.35 * t) })),
    pose: phases.map(t => ({ ...frame, poses: { [MESH]: sway(0.16 * t) } })),
    relight: phases.map(t => ({
      ...frame, light: { ...frame.light, key: { ...frame.light.key, to: [t, 0.52, 0.75] as const } },
    })),
  };
}
