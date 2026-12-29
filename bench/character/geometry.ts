import { GLTF, type Mesh, type Vec3 } from "@tonewright/scena";

export type Part = "face" | "iris" | "hair" | "fringe" | "skin" | "satin" | "veil" | "trim" | "light";
type Range = { part: Part; first: number; count: number };

const AROUND = 80;
const ROWS = 40;
const TURN = 2 * Math.PI;

export function character() {
  const positions: number[] = [], indices: number[] = [], normals: number[] = [], tangents: number[] = [];
  const uvs: number[] = [], weights: number[] = [], joints: number[] = [];
  const ranges: Range[] = [];
  function part(part: Part, [x, y, z]: Vec3, [width, height, depth]: Vec3, tilt = 0) {
    const start = positions.length / 3, first = indices.length;
    const c = Math.cos(tilt), s = Math.sin(tilt);
    function direction(buffer: number[], a: number, b: number, d: number, w: number) {
      const gain = 127 / Math.hypot(a, b, d);
      buffer.push(Math.round((c * a - s * b) * gain), Math.round((s * a + c * b) * gain), Math.round(d * gain), w);
    }
    for (let row = 0; row <= ROWS; row++) {
      const v = row / ROWS;
      const latitude = (0.5 - v) * Math.PI;
      const radius = Math.cos(latitude), ny = Math.sin(latitude);
      const moving = part === "fringe" || part === "hair" || part === "veil";
      const tip = moving ? Math.round(255 * v * v) : 0;
      for (let col = 0; col <= AROUND; col++) {
        const u = col / AROUND, angle = (u - 0.5) * TURN;
        const nx = Math.sin(angle) * radius, nz = Math.cos(angle) * radius;
        positions.push(x + c * width * nx - s * height * ny, y + s * width * nx + c * height * ny, z + depth * nz);
        direction(normals, nx / width, ny / height, nz / depth, 0);
        direction(tangents, width * Math.cos(angle), 0, -depth * Math.sin(angle), -127);
        // Fit the iris map on the visible hemisphere. V grows toward the lower lid.
        if (part === "iris") uvs.push(0.5 + nx * 0.5, 0.5 - ny * 0.5);
        else uvs.push(u, v);
        joints.push(0, 1, 0, 0, 0, 0, 0, 0);
        weights.push(255 - tip, tip, 0, 0, 0, 0, 0, 0);
        if (!row || !col) continue;
        const d = start + row * (AROUND + 1) + col, b = d - AROUND - 1;
        if (row > 1) indices.push(b - 1, d - 1, b);
        if (row < ROWS) indices.push(b, d - 1, d);
      }
    }
    ranges.push({ part, first, count: indices.length - first });
  }

  part("skin", [0, -0.5, 0], [0.28, 0.69, 0.3]);
  part("satin", [0, -1.08, 0], [1.32, 0.56, 0.55]);
  part("trim", [0, -0.63, 0], [0.35, 0.12, 0.36]);
  part("face", [0, 0.34, 0], [0.66, 0.79, 0.65]);
  part("hair", [0, 0.55, -0.23], [0.81, 0.8, 0.74]);
  for (const side of [-1, 1]) {
    part("iris", [side * 0.25, 0.32, 0.6], [0.145, 0.086, 0.052], side * 0.08);
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      part("hair", [side * (0.61 + 0.32 * t), 0.16, 0.26 - t * 0.6], [0.13, 0.95 - 0.22 * t, 0.18], side * (0.08 + 0.24 * t));
    }
    part("veil", [side * 0.76, -0.87, 0.39], [0.68, 0.18, 0.19], -side * 0.45);
    part("light", [side * 0.57, -0.29, 0.52], [0.05, 0.11, 0.055]);
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      part("fringe", [side * (0.08 + 0.42 * t), 0.77, 0.64 - t * 0.13], [0.098, 0.55 - 0.13 * t, 0.108], side * (0.28 + 0.25 * t));
    }
  }
  part("light", [0, -0.87, 0.57], [0.1, 0.16, 0.08]);
  const mesh: Mesh = {
    space: GLTF, positions: new Float32Array(positions), indices: new Uint32Array(indices),
    normals: new Int8Array(normals), tangents: new Int8Array(tangents), uvs: new Float32Array(uvs),
    skin: { weights: new Uint8Array(weights), joints: new Uint16Array(joints) },
  };
  return { mesh, ranges };
}
