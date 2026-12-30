import { orbit, Viewer, type Light } from "@tonewright/scena";
import { WUWA, ZZZ, type Lighting, type Profile, type Slots, type ZzzPart, type ZzzSheets } from "../dist/index.js";

const space = { up: "+z", facing: "-y", winding: "ccw", hand: "right" } as const;
const head = { forward: [0, -1, 0], right: [-1, 0, 0] } as const;

// One list holds every game, checked by the compiler.
const games: readonly Profile[] = [WUWA, ZZZ];

async function draw() {
  const canvas = document.querySelector("canvas")!;
  const viewer = new Viewer(canvas, { shadings: games.flatMap(game => game.shadings), scale: 1 });
  try {
    // A shallow arch, so lighting and highlights vary across it. Vertex blue 16 opens the face map.
    const columns = 33, positions = [], normals = [], uvs = [], uvs2 = [], colours = [], indices = [];
    for (let i = 0; i < columns; i++) {
      const u = i / (columns - 1), angle = (u - 0.5) * 2;
      for (const v of [0, 1]) {
        positions.push(Math.sin(angle), -Math.cos(angle), v * 1.6 - 0.8);
        normals.push(Math.round(127 * Math.sin(angle)), Math.round(-127 * Math.cos(angle)), 0, 0);
        uvs.push(u, 1 - v);
        uvs2.push(0.75, 0.05);
        colours.push(18, 128, 16, 0);
      }
      if (i) indices.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1);
    }
    const mesh = { space, positions: new Float32Array(positions), normals: new Int8Array(normals), uvs: new Float32Array(uvs),
      uvs2: new Float32Array(uvs2), colours: new Uint8Array(colours), indices: new Uint32Array(indices) };
    viewer.mesh("front", mesh);
    // Off the face map, the second UVs hold the angle for each side.
    viewer.mesh("unmapped", { ...mesh, colours: mesh.colours.map((v, i) => (i % 4 === 2 ? 0 : v)) });
    viewer.mesh("back", { ...mesh, space: { ...space, winding: "cw" }, normals: mesh.normals.map(n => -n) });
    const texture = (id: string, data: number[], srgb = false, width = data.length / 4, height = 1) =>
      viewer.texture(id, { format: "rgba8", width, height, srgb, data: new Uint8Array(data) });
    texture("base", [180, 180, 180, 255], true);
    texture("sides", [200, 40, 40, 255, 40, 40, 200, 255], true);
    [230, 180, 128, 76, 25].forEach((red, slot) => texture("slot" + slot, [red, 0, 255, 255]));
    texture("smooth", [255, 200, 255, 255]);
    texture("unmasked", [255, 200, 0, 255]);
    texture("cap", [255, 255, 255, 255], true);
    texture("angles", [20, 128, 0, 255, 235, 128, 0, 255]);
    texture("palette", Array.from({ length: 256 }, (_, i) => (i === 18 ? [0, 128, 0, 255] : [128, 0, 0, 255])).flat(), true, 16, 16);
    const camera = orbit.camera(orbit.facing(orbit.frame(viewer.box("front")!, canvas), orbit.FRONT), 1, viewer.box("front")!);
    await viewer.ready();

    const studio = ZZZ.lighting[0];
    async function render(part: ZzzPart, sheets: ZzzSheets, { room = studio, key = room.light.key as Light["key"], on = "front", base = "base" } = {}) {
      const { look, ...bindings } = ZZZ.wornBy(part, sheets);
      const { scene } = room;
      const frame = { camera, scene, light: { ...room.light, key }, finish: { tone: false } as const,
        draws: [{ mesh: on, material: look.material({ base, ...bindings }) }] };
      if (!viewer.draw(frame)) throw Error("Incomplete frame");
      const { data } = (await viewer.capture())!;
      return data;
    }
    type Pixels = Awaited<ReturnType<typeof render>>;
    const changes = (a: Pixels, b: Pixels) => a.filter((v, i) => v !== b[i]).length;
    const at = (pixels: Pixels, x: number) => [...pixels.subarray((96 * 192 + x) * 4, (96 * 192 + x) * 4 + 3)];
    const sum = (pixels: Pixels) => pixels.reduce((a, b, i) => a + (i % 4 === 3 ? 0 : b), 0);
    const from = (...to: [number, number, number]) => ({ to, colour: [0.9, 0.9, 0.9] as const });

    // Light from behind leaves every slot in its own shade.
    const hues = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1]] as const;
    const shades = [];
    for (let slot = 0; slot < 5; slot++) {
      const room: Lighting = { ...studio, light: { ...studio.light, sky: [0, 0, 0], ground: [0, 0, 0] } };
      shades.push(at(await render({ kind: "Body", slots: { skin: null, shadow: hues, shallow: hues, shine: 0, rim: Array(5).fill([0, 0, 0]) } },
        { light: "slot" + slot }, { room, key: from(0, 0, -1) }), 96).map(v => (v > 8 ? 1 : 0)));
    }

    const slotted = (slots: Slots, areas = "smooth", matcaps: string[] = []) =>
      render({ kind: "Body", slots: { skin: null, ...slots } }, { light: "slot0", areas, matcaps }, { key: from(0, 0, 1) });
    const plain = await slotted({ shine: 0 });
    const cap = (blend: "add" | "replace" | "overlay") => ({ shine: 0, matcaps: [{ sheet: 0, tint: [1, 0.2, 0.1] as const, blend }] });
    const blends = [];
    for (const blend of ["add", "replace", "overlay"] as const) blends.push(sum(await slotted(cap(blend), "smooth", ["cap"])) - sum(plain));
    const dark = { key: { to: [0, 0, 1], colour: [0, 0, 0] } as const };
    texture("low", [255, 200, 40, 255]);
    const glow = (slots: Slots, matcaps: string[] = []) =>
      render({ kind: "Body", slots: { shine: 0, matcaps: [{ sheet: 0, strength: 0 }], ...slots } }, { areas: "low", matcaps }, dark);
    const emission = [[0, 1, 0]] as const;
    const unlit = sum(await glow({}));
    texture("halves", [255, 255, 255, 255, 0, 0, 0, 255], true);
    const refracted = (offset: number) => slotted({ shine: 0, matcaps: [{ sheet: 0, refract: { repeat: [0, 0], offset: [offset, 0], depth: 0 } }] }, "smooth", ["halves"]);

    const face = (key: Light["key"], on = "front") => render({ kind: "Face", coded: true, head }, { faceDistance: "angles" }, { key, on });
    const right = await face(from(-0.95, 0, -0.1)), left = await face(from(0.95, 0, -0.1));
    const own = [await face(from(-0.95, 0, 0), "unmapped"), await face(from(0.95, 0, 0), "unmapped")];
    texture("nose", [180, 180, 180, 0], true);
    const nosed = (to: readonly [number, number, number]) => render(
      { kind: "Face", head: { forward: to, right: [to[1], -to[0], 0] }, nose: { level: 0.9, below: 0.6 } }, { base: "nose" });
    const iris = at(await render({ kind: "Eye", coded: true }, { palette: "palette" }), 96);
    return {
      shades, blends,
      masked: changes(plain, await slotted(cap("add"), "unmasked", ["cap"])) - changes(plain, await slotted({ shine: 0 }, "unmasked")),
      spots: [sum(await slotted({ size: [1] })) - sum(plain), sum(await slotted({ size: [15] })) - sum(plain)],
      // Low in the mask the glow gives way to a matcap, unless the material keeps them apart.
      glow: [await glow({ emission }), await glow({ emission, masked: false }, ["cap"]), await glow({ emission }, ["cap"])].map(p => sum(p) - unlit),
      refracted: [sum(await refracted(0.25)), sum(await refracted(0.75))],
      unmapped: own.map(p => at(p, 96)[2]),
      headless: changes(await render({ kind: "Face" }, {}), await render({ kind: "Face" }, { faceDistance: "angles" })),
      nose: [at(await nosed([0, -1, 0]), 96), at(await nosed([1, 0, 0]), 96)].map(c => c[0]),
      faces: [at(right, 60), at(right, 132), at(left, 60), at(left, 132)].map(c => c[2]),
      iris,
      inside: [at(await render({ kind: "Body" }, { base: "sides" }, { on: "back", base: "sides" }), 60),
        at(await render({ kind: "Body", doubleSided: true }, { base: "sides" }, { on: "back", base: "sides" }), 60)],
      replay: changes(plain, await slotted({ shine: 0 })),
      glError: canvas.getContext("webgl2")!.getError(),
    };
  } finally { viewer.dispose(); }
}
Object.assign(window, { zzz: draw() });
