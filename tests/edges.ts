import { orbit, Viewer, type Vec3 } from "@tonewright/scena";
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
    viewer.texture("paint", { format: "rgba8", width: 1, height: 1, srgb: false, data: new Uint8Array([255, 0, 0, 255]) });
    viewer.texture("regions", { format: "rgba8", width: 1, height: 1, srgb: false, data: new Uint8Array([0, 0, 1, 255]) });
    viewer.texture("open", { format: "rgba8", width: 1, height: 1, srgb: false, data: new Uint8Array([0, 0, 0, 255]) });
    await viewer.ready();

    async function row(room: Lighting, worn: ReturnType<typeof WUWA.wornBy | typeof ZZZ.wornBy>, values: Record<string, number>, mesh: string, colour: Vec3 = [0.2, 0.2, 0.2], finish: Lighting["finish"] = { tone: false }) {
      const scene = Object.fromEntries(Object.entries(room.scene).map(([name, held]) => [name, { ...held, ...values }]));
      const { look, textures, values: own } = worn;
      const material = look.material({ colour, textures, values: own });
      if (!viewer.draw({ camera, scene, light: room.light, finish, draws: [{ mesh, material }] })) throw Error("Incomplete frame");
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
      return { left: sum(added.slice(0, ROW)), right: sum(added.slice(ROW)), reach: within(3), band: within(Math.max(3, Math.max(...strength) / 4)) };
    }
    const lit = (x: number): Lighting => ({ ...WUWA.lighting[0], light: { ...WUWA.lighting[0].light, key: { to: [x, 0.4, 0.6], colour: [1, 1, 1] } } });
    const room = lit(0.7), worn = WUWA.wornBy({ kind: "Body" }, {}), plain = await row(room, worn, {}, "level");
    const other = await row({ ...room, light: { ...room.light, back: { to: [0.4, 0.5, -0.8], colour: [9, 0, 0] } } }, worn, {}, "level");
    const slots = { shine: 0, rim: [[1, 1, 1]] } as const;
    // A pale skin, read from the lit edge to the shaded one.
    const pale = [0.6, 0.41, 0.38] as const, response = { source: 1, least: 0, scattering: [0.4, 0.4, 0.4], skinScattering: [0.75, 0.66, 0.61] } as const;
    const skinned = { ...lit(0.9), light: { ...lit(0.9).light, key: { to: [0.95, 0.1, 0.3], colour: [1, 1, 1] } } } as const;
    const regions = { decode: { channel: 2, scale: 255.5, mask: 7, shift: 3 }, second: -1, skin: [1, 2, 0], specular: null } as const;
    const tones = async (worn: Parameters<typeof row>[1], colour: Vec3 = pale, room: Lighting = skinned) => {
      const across = await row(room, worn, { rim_strength: 0 }, "level", colour);
      return { lit: across[140], flat: across[120], shade: across[45] };
    };
    const pair = async (room: Lighting) => [await tones(worn, [0.2, 0.2, 0.2], room), await tones(WUWA.wornBy({ kind: "Hair" }, {}), [0.2, 0.2, 0.2], room)];
    const locks = (maps: Parameters<typeof WUWA.wornBy>[1], colour?: Vec3) => row(skinned, WUWA.wornBy({ kind: "Hair" }, maps), { rim_strength: 0 }, "level", colour);
    const lift = async (colour: Vec3) => {
      const bare = await locks({}, colour), paint = await locks({ light: "paint" }, colour);
      return [110, 150].map(x => paint[x][1] - bare[x][1]);
    };
    const reached = async (maps: Parameters<typeof locks>[0]) => (await locks(maps)).filter(pixel => pixel[1] > 100).length;
    // Daylight as a host draws it, on a pale skin, a grey cloth and grey hair.
    const [daylight] = WUWA.lighting;
    const shown = async (worn: Parameters<typeof row>[1], colour: Vec3, x = 125) => (await row({ ...daylight, light: { ...daylight.light, key: { ...daylight.light.key, to: skinned.light.key.to } } }, worn, { rim_strength: 0 }, "level", colour, daylight.finish))[x];
    return {
      noon: [await shown(WUWA.wornBy({ kind: "Body", response }, {}), [0.8, 0.55, 0.5]), await shown(worn, [0.4, 0.4, 0.4]), await shown(WUWA.wornBy({ kind: "Hair" }, {}), [0.4, 0.4, 0.4])],
      noonShade: await shown(WUWA.wornBy({ kind: "Body", response }, {}), [0.8, 0.55, 0.5], 45),
      glow: await shown({ look: WUWA.emissive, textures: {}, values: {} } as unknown as Parameters<typeof row>[1], [0.35, 1.8, 3.2]),
      skin: await tones(WUWA.wornBy({ kind: "Body", response }, {})), face: await tones(WUWA.wornBy({ kind: "Face" }, {})),
      region: await tones(WUWA.wornBy({ kind: "Body", family: 1, regions }, { areas: "regions", light: "open" })),
      cherry: await tones(WUWA.wornBy({ kind: "Body" }, {}), [0.5, 0.05, 0.06]), brown: await tones(WUWA.wornBy({ kind: "Eye" }, {}), [0.3, 0.15, 0.08]),
      blond: await tones(WUWA.wornBy({ kind: "Hair" }, {})),
      cloth: [await rim(lit(-0.7), WUWA.wornBy({ kind: "Body" }, {})), await rim(lit(0.7), WUWA.wornBy({ kind: "Body" }, {}))],
      hair: await rim(lit(0.7), WUWA.wornBy({ kind: "Hair" }, {})),
      // Grey, so that only the light tells hair from cloth.
      grey: [await pair(skinned), await pair({ ...WUWA.lighting[2], light: { ...WUWA.lighting[2].light, key: skinned.light.key } })],
      // How far full paint lifts dark and pale hair, where it faces the camera and where it turns away.
      painted: [await lift([0.03, 0.03, 0.03]), await lift([0.6, 0.6, 0.6])],
      // This map paints no highlight.
      held: [await reached({}), await reached({ light: "strands" })],
      back: plain.filter((pixel, x) => pixel.some((v, i) => v !== other[x][i])).length,
      zzz: [await rim(ZZZ.lighting[0], ZZZ.wornBy({ kind: "Body", slots: { ...slots, skin: null } }, {}), "raised"),
        await rim(ZZZ.lighting[0], ZZZ.wornBy({ kind: "Body", slots: { ...slots, skin: 0 } }, {}), "raised")],
    };
  } finally { viewer.dispose(); }
}
Object.assign(window, { edges: draw() });
