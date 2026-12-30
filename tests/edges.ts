import { orbit, Viewer } from "@tonewright/scena";
import { WUWA, ZZZ, type Lighting } from "../dist/index.js";

const SIZE = 192, ROW = SIZE / 2;

/** Draw half a cylinder with and without its rim, and read the difference across the middle row. */
async function draw() {
  const viewer = new Viewer(document.querySelector("canvas")!, { shadings: [...WUWA.shadings, ...ZZZ.shadings], scale: 1 });
  try {
    // Normals that lean up as well: over cloth ZZZ gathers its rim at the top.
    const columns = 97, positions = [], level = [], raised = [], indices = [];
    for (let i = 0; i < columns; i++) {
      const angle = (i / (columns - 1) - 0.5) * 3.1, [x, y] = [Math.sin(angle), -Math.cos(angle)];
      for (const v of [0, 1]) {
        positions.push(x, y, v * 1.6 - 0.8);
        level.push(Math.round(127 * x), Math.round(127 * y), 0, 0);
        raised.push(Math.round(90 * x), Math.round(90 * y), 90, 0);
      }
      if (i) indices.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1);
    }
    for (const [name, normals] of Object.entries({ level, raised })) {
      viewer.mesh(name, { space: { up: "+z", facing: "-y", winding: "ccw", hand: "right" },
        positions: new Float32Array(positions), normals: new Int8Array(normals), indices: new Uint32Array(indices) });
    }
    const box = viewer.box("level")!;
    const camera = orbit.camera({ ...orbit.frame(box, { width: SIZE, height: SIZE }), elevation: 0 }, 1, box);
    viewer.texture("strands", { format: "rgba8", width: 1, height: 1, srgb: false, data: new Uint8Array([0, 200, 255, 255]) });
    await viewer.ready();

    async function row(room: Lighting, worn: ReturnType<typeof WUWA.wornBy | typeof ZZZ.wornBy>, values: Record<string, number>, mesh: string) {
      const scene = Object.fromEntries(Object.entries(room.scene).map(([name, held]) => [name, { ...held, ...values }]));
      const { look, textures, values: own } = worn;
      const material = look.material({ colour: [0.2, 0.2, 0.2], textures, values: own });
      if (!viewer.draw({ camera, scene, light: room.light, finish: { tone: false }, draws: [{ mesh, material }] })) throw Error("Incomplete frame");
      const { data } = (await viewer.capture())!;
      return Array.from({ length: SIZE }, (_, x) => [...data.subarray((ROW * SIZE + x) * 4, (ROW * SIZE + x) * 4 + 4)]);
    }
    async function rim(room: Lighting, worn: Parameters<typeof row>[1], mesh = "level") {
      const [on, off] = [await row(room, worn, {}, mesh), await row(room, worn, { rim_strength: 0 }, mesh)];
      const added = on.map((pixel, x) => pixel.slice(0, 3).map((v, i) => v - off[x][i]));
      const sum = (part: number[][]) => part.flat().reduce((a, b) => a + b, 0);
      const first = on.findIndex(pixel => pixel[3] === 255), last = on.map(pixel => pixel[3]).lastIndexOf(255);
      // Two codes of the browser's rounding are no light.
      const strength = added.slice(first, last + 1).map(pixel => Math.max(...pixel.map(Math.abs)));
      const within = (least: number) => Math.max(-1, ...strength.map((v, x) => (v >= least ? Math.min(x, last - first - x) : -1)));
      const dimmest = Math.min(...on.slice(first, last + 1).map((pixel, x) => pixel[0] / Math.max(1, off[first + x][0])));
      return { dimmest, left: sum(added.slice(0, ROW)), right: sum(added.slice(ROW)), reach: within(3), band: within(Math.max(3, Math.max(...strength) / 4)) };
    }
    const lit = (x: number): Lighting => ({ ...WUWA.lighting[0], light: { ...WUWA.lighting[0].light, key: { to: [x, 0.4, 0.6], colour: [1, 1, 1] } } });
    const room = lit(0.7), worn = WUWA.wornBy({ kind: "Body" }, {}), plain = await row(room, worn, {}, "level");
    const other = await row({ ...room, light: { ...room.light, back: { to: [0.4, 0.5, -0.8], colour: [9, 0, 0] } } }, worn, {}, "level");
    const slots = { shine: 0, rim: [[1, 1, 1]] } as const;
    return {
      cloth: [await rim(lit(-0.7), WUWA.wornBy({ kind: "Body" }, {})), await rim(lit(0.7), WUWA.wornBy({ kind: "Body" }, {}))],
      hair: await rim(lit(0.7), WUWA.wornBy({ kind: "Hair" }, {})),
      mapped: await rim(lit(0.7), WUWA.wornBy({ kind: "Hair" }, { light: "strands" })),
      back: plain.filter((pixel, x) => pixel.some((v, i) => v !== other[x][i])).length,
      zzz: [await rim(ZZZ.lighting[0], ZZZ.wornBy({ kind: "Body", slots: { ...slots, skin: null } }, {}), "raised"),
        await rim(ZZZ.lighting[0], ZZZ.wornBy({ kind: "Body", slots: { ...slots, skin: 0 } }, {}), "raised")],
    };
  } finally { viewer.dispose(); }
}
Object.assign(window, { edges: draw() });
