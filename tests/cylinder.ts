import { orbit, Viewer, type Vec3 } from "@tonewright/scena";
import { WUWA, ZZZ, type Lighting } from "../dist/index.js";

const SIZE = 192, ROW = SIZE / 2;

type Worn = ReturnType<typeof WUWA.wornBy | typeof ZZZ.wornBy>;

/** Draw half a cylinder and read its middle row: the rim, the tones of skin and hair, and Daylight as a host sees it. */
async function draw() {
  const canvas = document.querySelector("canvas")!;
  const viewer = new Viewer(canvas, { shadings: [...WUWA.shadings, ...ZZZ.shadings], scale: 1 });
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
    const maps = { strands: [0, 200, 255, 255], paint: [255, 0, 0, 255], regions: [0, 0, 1, 255], open: [0, 0, 0, 255] };
    for (const [name, rgba] of Object.entries(maps)) viewer.texture(name, { format: "rgba8", width: 1, height: 1, srgb: false, data: new Uint8Array(rgba) });
    await viewer.ready();

    async function row(room: Lighting, worn: Worn, values: Record<string, number>, mesh: string, colour: Vec3 = [0.2, 0.2, 0.2], finish: Lighting["finish"] = { tone: false }) {
      const scene = Object.fromEntries(Object.entries(room.scene).map(([name, held]) => [name, { ...held, ...values }]));
      const { look, textures, values: own } = worn;
      const material = look.material({ colour, textures, values: own });
      if (!viewer.draw({ camera, scene, light: room.light, finish, draws: [{ mesh, material }] })) throw Error("Incomplete frame");
      const { data } = (await viewer.capture())!;
      return Array.from({ length: SIZE }, (_, x) => [...data.subarray((ROW * SIZE + x) * 4, (ROW * SIZE + x) * 4 + 4)]);
    }
    async function rim(room: Lighting, worn: Worn, mesh = "level") {
      const [on, off] = [await row(room, worn, {}, mesh), await row(room, worn, { rim_strength: 0 }, mesh)];
      const added = on.map((pixel, x) => pixel.slice(0, 3).map((v, i) => v - off[x][i]));
      const sum = (part: number[][]) => part.flat().reduce((a, b) => a + b, 0);
      const first = on.findIndex(pixel => pixel[3] === 255), last = on.map(pixel => pixel[3]).lastIndexOf(255);
      // Two codes of the browser's rounding are no light.
      const strength = added.slice(first, last + 1).map(pixel => Math.max(...pixel.map(Math.abs)));
      const within = (least: number) => Math.max(-1, ...strength.map((v, x) => (v >= least ? Math.min(x, last - first - x) : -1)));
      return { left: sum(added.slice(0, ROW)), right: sum(added.slice(ROW)), reach: within(3), band: within(Math.max(3, Math.max(...strength) / 4)) };
    }
    const grey = [0.2, 0.2, 0.2] as const, pale = [0.6, 0.41, 0.38] as const, noRim = { rim_strength: 0 };
    const from = (room: Lighting, to: Vec3): Lighting => ({ ...room, light: { ...room.light, key: { to, colour: [1, 1, 1] } } });
    const [daylight, , neutral] = WUWA.lighting;
    const across = (x: number) => from(daylight, [x, 0.4, 0.6]), side: Vec3 = [0.95, 0.1, 0.3];
    // Columns of the middle row, from the shaded side to the lit one.
    const SHADED = 45, FACING = 110, LIT = 120, TURNED = 150, RIGHT = 140;

    const cloth = WUWA.wornBy({ kind: "Body" }, {}), hair = WUWA.wornBy({ kind: "Hair" }, {});
    const response = { source: 1, least: 0, scattering: [0.4, 0.4, 0.4], skinScattering: [0.75, 0.66, 0.61] } as const;
    const regions = { decode: { channel: 2, scale: 255.5, mask: 7, shift: 3 }, second: -1, skin: [1, 2, 0], specular: null } as const;
    const body = WUWA.wornBy({ kind: "Body", response }, {});
    const mapped = WUWA.wornBy({ kind: "Body", family: 1, regions }, { areas: "regions", light: "open" });

    async function tones(worn: Worn, colour: Vec3 = pale, room: Lighting = daylight) {
      const pixels = await row(from(room, side), worn, noRim, "level", colour);
      return { right: pixels[RIGHT], lit: pixels[LIT], shade: pixels[SHADED] };
    }
    const locks = (light: string | undefined, colour?: Vec3) => row(from(daylight, side), WUWA.wornBy({ kind: "Hair" }, { light }), noRim, "level", colour);
    async function painted(colour: Vec3) {
      const bare = await locks(undefined, colour), paint = await locks("paint", colour);
      return { facing: paint[FACING][1] - bare[FACING][1], turned: paint[TURNED][1] - bare[TURNED][1] };
    }
    const reached = async (light?: string) => (await locks(light)).filter(pixel => pixel[1] > 100).length;
    // Daylight with its own finish and light, turned to the side.
    async function noon(worn: Worn, colour: Vec3) {
      const room = { ...daylight, light: { ...daylight.light, key: { ...daylight.light.key, to: side } } };
      const pixels = await row(room, worn, noRim, "level", colour, daylight.finish);
      return { lit: pixels[LIT], shade: pixels[SHADED] };
    }
    async function backLight() {
      const room = across(0.7), red: Lighting = { ...room, light: { ...room.light, back: { to: [0.4, 0.5, -0.8], colour: [9, 0, 0] } } };
      const plain = await row(room, cloth, {}, "level"), other = await row(red, cloth, {}, "level");
      return plain.filter((pixel, x) => pixel.some((v, i) => v !== other[x][i])).length;
    }
    const slots = { shine: 0, rim: [[1, 1, 1]] } as const;
    const zzz = (skin: number | null) => rim(ZZZ.lighting[0], ZZZ.wornBy({ kind: "Body", slots: { ...slots, skin } }, {}), "raised");
    return {
      rim: {
        left: await rim(across(-0.7), cloth), right: await rim(across(0.7), cloth), hair: await rim(across(0.7), hair),
        back: await backLight(), zzz: { cloth: await zzz(null), skin: await zzz(0) },
      },
      skin: {
        body: await tones(body), face: await tones(WUWA.wornBy({ kind: "Face" }, {})), mapped: await tones(mapped),
        // Warm, but not skin.
        cherry: await tones(cloth, [0.5, 0.05, 0.06]), iris: await tones(WUWA.wornBy({ kind: "Eye" }, {}), [0.3, 0.15, 0.08]), blond: await tones(hair),
      },
      hair: {
        daylight: { cloth: await tones(cloth, grey), hair: await tones(hair, grey) },
        neutral: { cloth: await tones(cloth, grey, neutral), hair: await tones(hair, grey, neutral) },
        dark: await painted([0.03, 0.03, 0.03]), pale: await painted([0.6, 0.6, 0.6]),
        reach: await reached(), held: await reached("strands"),
      },
      noon: {
        skin: await noon(body, [0.8, 0.55, 0.5]), cloth: await noon(cloth, [0.4, 0.4, 0.4]), hair: await noon(hair, [0.4, 0.4, 0.4]),
        glow: await noon({ look: WUWA.emissive, textures: {}, values: {} } as unknown as Worn, [0.35, 1.8, 3.2]),
      },
      glError: canvas.getContext("webgl2")!.getError(),
    };
  } finally { viewer.dispose(); }
}
Object.assign(window, { cylinder: draw() });
