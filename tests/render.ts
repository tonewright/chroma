import { layer, layered, orbit, toLinear, Viewer, type Draw, type Material, type Vec3 } from "@tonewright/scena";
import { classicBody, WUWA, wornBy, type Lighting, type SkinResponse } from "../dist/index.js";

async function draw() {
  const canvas = document.querySelector("canvas")!;
  const tint = layer({
    name: "tint", scene: { gain: "float" },
    shade: "vec3 shade(Surface s, Light l, vec3 under) { return scene.gain * under; }",
  });
  const lamp = layered(WUWA.emissive, tint);
  const viewer = new Viewer(canvas, { shadings: [...WUWA.shadings, ...WUWA.details.shadings, lamp], scale: 1 });
  try {
    const panel = {
      positions: new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]),
      normals: new Int8Array([-120,-41,0,0, 120,-41,0,0, 120,-41,0,0, -120,-41,0,0]),
      tangents: new Int8Array([41,-120,0,127, 41,120,0,127, 41,120,0,127, 41,-120,0,127]),
      indices: new Uint32Array([0,1,2, 0,2,3]),
      uvs: new Float32Array([0,0, 1,0, 1,1, 0,1]),
      space: { up: "+z", facing: "-y", winding: "ccw", hand: "right" },
    } as const;
    viewer.mesh("panel", panel);
    // Exact powers of two keep the world coordinates identical across placements.
    const units = 128;
    viewer.mesh("large", { ...panel, positions: panel.positions.map(x => x * units) });
    const k = 1 / units;
    const scaled = { mesh: "large", place: new Float32Array([k,0,0,0, 0,k,0,0, 0,0,k,0, 0,0,0,1]) };
    // A synthetic classic skin with a gently tilted tangent-space normal.
    const texture = (id: string, rgba: number[], srgb = false) =>
      viewer.texture(id, { format: "rgba8", width: 1, height: 1, srgb, data: new Uint8Array(rgba) });
    texture("colour", [179, 149, 124, 255], true);
    texture("areas", [0, 0, 17, 255]);
    texture("open", [255, 0, 0, 255]);
    texture("mask", [249, 104, 0, 255]);
    texture("soft", [249, 255, 0, 255]);
    texture("cloth", [0, 0, 0, 255]);
    texture("clear", [255, 255, 255, 0]);
    texture("clothGreen", [0, 255, 0, 255]);
    texture("metal", [128, 128, 255, 222]);
    texture("flat", [128, 128, 43, 222]);
    texture("gloss", [128, 128, 43, 60]);
    texture("bump", [142, 135, 43, 222]);
    const fit = classicBody({
      hasTangents: true, diffuse: "colour",
      normal: { id: "bump", blue: 43, alpha: 222 }, light: { id: "mask", blue: 0 },
    });
    if (!fit) throw Error("Classic maps rejected");
    const box = viewer.box("panel")!;
    const camera = orbit.camera(orbit.facing(orbit.frame(box, canvas), orbit.FRONT), 1, box);
    await viewer.ready();
    function body(mask = "mask", response?: SkinResponse, bump = "bump", sheet = 0) {
      const { look, textures, values } = wornBy({ kind: "Body", response, sheet }, { light: mask, bump });
      return look.material({ values, textures, base: "colour" });
    }

    async function render(room: Lighting, material: Material, show?: "unlit", target: Pick<Draw, "mesh" | "place"> = { mesh: "panel" }) {
      const { light, scene, finish } = room;
      const draw = { camera, light, scene, finish, show, draws: [{ ...target, material }] };
      if (!viewer.draw(draw)) throw Error("Incomplete material or frame");
      const frame = await viewer.capture();
      if (!frame || frame.width !== 192 || frame.height !== 192) throw Error("Unexpected image size");
      return frame.data;
    }
    const colours = [];
    for (const room of WUWA.lighting) colours.push((await render(room, body())).reduce((a, b) => a + b, 0));

    const inspection = WUWA.lighting[2];
    const part = await render(inspection, body());
    const changes = (left: typeof part, right: typeof part) => left.filter((v, i) => v !== right[i]).length;
    async function details() {
      const { maskedBody, maskedPlain, pigmentedHair, mark } = WUWA.details;
      const fabric = { texture: "cloth", density: 1, edge: 0.5 };
      const hidden = await render(inspection, maskedPlain({ base: "colour" }, { ...fabric, texture: "clear" }));
      const { look, ...bindings } = wornBy({ kind: "Hair", hairScattering: [0, 0, 0] }, { light: "mask" });
      const strand = { ...bindings, base: "colour" };
      const held = { ...strand, textures: { ...strand.textures, light: "clothGreen" } };
      const bright = { ...strand, colour: [3, 1, 1] as const };
      const ink = (base: string) => render(inspection, mark.material({ base }));
      return {
        hidden: hidden.some(value => value !== 0),
        opaque: changes(part, await render(inspection, maskedBody(body(), fabric))),
        pigment: changes(await render(inspection, look.material(strand)), await render(inspection, pigmentedHair.material(strand))),
        held: changes(await render(inspection, look.material(held)), await render(inspection, pigmentedHair.material(held))),
        bright: changes(await render(inspection, look.material(bright)), await render(inspection, pigmentedHair.material(bright))),
        ink: changes(await ink("colour"), await ink("cloth")),
      };
    }
    const zero: SkinResponse = { source: "mask", least: 0, scattering: [0, 0, 0], skinScattering: [0, 0, 0] };
    const muted = await render(inspection, body("mask", zero));
    const cloth = await render(inspection, body("cloth"));
    const unlit = await render(inspection, body(), "unlit");

    async function regionTables() {
      const decode = { channel: 2, scale: 255.5, mask: 7, shift: 3 };
      const mapped = (specular: readonly number[] | null, second = -1) => {
        // Skin has no highlight, so keep it off the regions under test.
        const regions = { decode, second, skin: [6, 7, 0] as const, specular };
        const { look, ...bindings } = wornBy({ kind: "Body", family: 1, sheet: 2, regions }, { areas: "areas", light: "open", bump: "gloss" });
        return render(inspection, look.material({ base: "colour", ...bindings }));
      };
      // ID 17 selects slot 1, or slot 2 when the light map selects the upper bits.
      const absent = await mapped(null);
      const full = await mapped([0, 1, 0, 0, 0]);
      const short = await mapped([1]);
      return {
        full: changes(absent, full),
        short: changes(full, short),
        second: changes(short, await mapped([0, 1, 0], 0)),
        replay: changes(absent, await mapped(null)),
      };
    }

    async function transition() {
      // Isolate the profile from the supplied tint and the tone curve.
      const sweep: Lighting = {
        ...inspection, finish: { tone: false },
        // A narrow cel edge exposes the extra width that skin scattering adds.
        scene: { [WUWA.body.name]: { ...inspection.scene[WUWA.body.name], softness: 0.055 } },
        light: {
          ...inspection.light, key: { to: [1, 0, 0], colour: [1, 1, 1] },
          fill: { to: [0, 1, 0], colour: [0, 0, 0] },
        },
      };
      const white = [1, 1, 1] as const;
      const equal: SkinResponse = { ...zero, scattering: white, skinScattering: white };
      const row = (pixels: typeof part) => {
        const start = Math.floor(canvas.height / 2) * canvas.width * 4;
        return pixels.subarray(start, start + canvas.width * 4);
      };
      const dark = row(await render(sweep, body("mask", zero, "flat")));
      const bright = row(await render(sweep, body("mask", equal, "flat")));
      const widths = [0, 1, 2].map(channel => {
        const differences = Array.from({ length: canvas.width }, (_, x) => {
          const i = x * 4 + channel;
          return toLinear(bright[i] / 255) - toLinear(dark[i] / 255);
        });
        const half = Math.max(...differences) * 0.5;
        return differences.filter(n => n > half).length;
      });
      const metal = changes(await render(sweep, body("mask", zero, "metal", 1)),
        await render(sweep, body("mask", equal, "metal", 1)));
      const noKey: Lighting = { ...sweep, light: { ...sweep.light, key: { ...sweep.light.key, colour: [0, 0, 0] } } };
      const withoutKey = changes(await render(noKey, body("mask", zero)), await render(noKey, body("mask", equal)));

      // Compare the largest step along the same central section, away from the silhouette.
      const steepest = (pixels: typeof part) => {
        let step = 0;
        for (let x = canvas.width / 4; x < canvas.width * 3 / 4; x++) {
          const i = x * 4 + 1;
          step = Math.max(step, Math.abs(pixels[i] - pixels[i - 4]));
        }
        return step;
      };
      const skinStep = steepest(dark);
      const clothStep = steepest(row(await render(sweep, body("cloth", zero, "flat"))));
      return { widths, metal, withoutKey, skinStep, clothStep };
    }

    async function faceShadows() {
      const head = { forward: [0, -1, 0], right: [1, 0, 0] } as const;
      const turned = { forward: [1, 0, 0], right: [0, 1, 0] } as const;
      const face = (faceDistance?: string, axes: typeof head | typeof turned = head, faceContour?: "blue") => {
        const { look, textures, values } = wornBy({ kind: "Face", head: axes }, { faceDistance, faceContour });
        return look.material({ base: "colour", textures, values });
      };
      viewer.texture("cheeks", {
        format: "rgba8", width: 2, height: 1, srgb: false,
        data: new Uint8Array([32, 0, 0, 255, 224, 0, 0, 255]),
      });
      viewer.texture("nose", {
        format: "rgba8", width: 2, height: 1, srgb: false,
        data: new Uint8Array([255, 0, 0, 255, 255, 0, 255, 255]),
      });
      viewer.texture("relief", {
        format: "rgba8", width: 4, height: 1, srgb: false,
        data: new Uint8Array([0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 255, 255, 0, 0, 255, 255]),
      });
      viewer.texture("accent", {
        format: "rgba8", width: 2, height: 1, srgb: false,
        data: new Uint8Array([48, 0, 255, 255, 48, 0, 48, 255]),
      });
      const accent = face("accent", head, "blue");
      const shaded = face("relief", head, "blue");
      const detail = face("nose", head, "blue");
      texture("excluded", [255, 0, 0, 0]);
      texture("middle", [128, 0, 0, 255]);
      const beam = (x: number, y: number, z: number): Lighting => ({
        ...inspection, light: { ...inspection.light, key: { ...inspection.light.key, to: [x, y, z] } },
      });
      const side = beam(1, 0, 0);
      // The camera is tilted. Transform the panel's vertical axis into eye space.
      const above = beam(camera.view[8], camera.view[9], camera.view[10]);
      const delta = (pixels: typeof part) => pixels[4 * (96 * 192 + 126)] - pixels[4 * (96 * 192 + 65)];
      const mapped = face("cheeks");
      const right = await render(side, mapped);
      const left = await render(beam(-1, 0, 0), mapped);
      // With a uniform painted threshold the panel's curved normals must not
      // introduce another terminator between the two cheeks.
      const flat = await render(side, face("open"));
      // A low-frequency fill gradient is expected across the full width.
      // Bound the local contrast over eight pixels anywhere in the interior.
      let variation = 0;
      for (let x = 65; x <= 118; x++) {
        const i = 4 * (96 * 192 + x);
        variation = Math.max(variation, Math.abs(flat[i] - flat[i + 8 * 4]));
      }
      const cool: Lighting = {
        ...side, light: { ...side.light, ground: [0, 0, 0] },
      };
      const neutral: Lighting = {
        ...side, light: { ...side.light, ground: [0.35, 0.35, 0.35] },
      };
      const withoutBounce = await render(cool, face("cloth"));
      const withBounce = await render(neutral, face("cloth"));
      const returnLight = (i: number) => withBounce[i] - withoutBounce[i];
      const chin = 4 * (127 * 192 + 96);
      const middle = face("middle");
      // Alternate one code either side of the threshold. Compare to the
      // constant map along a row to isolate banding from the lighting gradient.
      viewer.texture("steps", {
        format: "rgba8", width: 128, height: 1, srgb: false,
        data: new Uint8Array(Array.from({ length: 128 }, (_, x) => [127 + 2 * (x % 2), 0, 0, 255]).flat()),
      });
      const smooth = await render(side, middle);
      const steps = await render(side, face("steps"));
      let ripple = 0;
      for (let x = 60; x < 132; x++) {
        const i = 4 * (96 * 192 + x);
        ripple = Math.max(ripple, Math.abs(steps[i] - smooth[i]));
      }
      const at = async (z: number) => (await render(beam(1, 0, z), middle))[4 * (96 * 192 + 96)];
      return {
        bounce: [returnLight(chin), returnLight(chin + 2)],
        cheekRight: delta(await render(side, accent)),
        cheekLeft: delta(await render(beam(-1, 0, 0), accent)),
        cheekRear: changes(await render(beam(1, 0, -2), accent), await render(beam(1, 0, -2), face("accent"))),
        rimRight: delta(await render(beam(1, 0, -0.75), shaded)),
        rimLeft: delta(await render(beam(-1, 0, -0.75), shaded)),
        noseRight: delta(await render(side, detail)),
        noseLeft: delta(await render(beam(-1, 0, 0), detail)),
        frontal: changes(await render(beam(0, 0, 1), face("open")), await render(beam(0, 0, 1), detail)),
        disabled: changes(flat, await render(side, face("nose"))),
        ripple, variation, spread: Math.abs(delta(flat)),
        crossing: [await at(-0.15), await at(0), await at(0.15)],
        right: delta(right), left: delta(left),
        head: changes(right, await render(side, face("cheeks", turned))),
        overhead: changes(await render(above, face()), await render(above, mapped)),
        excluded: changes(await render(side, face()), await render(side, face("excluded"))),
        unlit: changes(await render(side, face(), "unlit"), await render(side, mapped, "unlit")),
        replay: changes(right, await render(side, mapped)),
      };
    }
    async function costumes() {
      texture("veil", [179, 149, 124, 96], true);
      const spill = { radius: 0.42, colour: [0, 0, 2] } as const;
      const fabric = (bump: string, mask: string, lit = false, sheer = false, offset = 0) => {
        const part = wornBy({
          kind: "Body", fabric: sheer ? "sheer" : "satin", sheet: 3,
          spill: lit ? { ...spill, centre: [0, offset, 0] } : undefined,
        }, { bump, light: mask });
        return part.look.material({
          base: sheer ? "veil" : "colour", values: part.values, textures: part.textures, coverage: part.coverage,
        });
      };
      const satin = fabric("flat", "cloth");
      const plain = await render(inspection, body("cloth", undefined, "flat", 3));
      const dry = await render(inspection, satin);
      const tinted = { ...inspection, scene: { ...inspection.scene, tint: tint.lit({ gain: 1 }) } };
      const colour = [0.2, 0.7, 2] as const;
      const layeredLamp = await render(tinted, lamp.material({ colour }));
      const lit = await render(inspection, fabric("flat", "cloth", true));
      const veil = await render(inspection, fabric("flat", "cloth", false, true));
      const source = WUWA.emissive.material({ colour });
      const emitter = (level: number, strength = 0) => WUWA.emissive.material({
        colour: [level, level, level], values: { core: [0, 0, strength] },
      });
      const dark: Lighting = {
        ...inspection, light: { ...inspection.light, key: { ...inspection.light.key, colour: [0, 0, 0] } },
      };
      const centre = 4 * (96 * 192 + 96);
      return {
        core: (await render(dark, emitter(0.44, 2)))[centre + 2] - (await render(dark, emitter(0.44)))[centre + 2],
        tips: changes(await render(inspection, emitter(0.1)), await render(inspection, emitter(0.1, 2))),
        unlitCore: changes(await render(inspection, emitter(0.5), "unlit"), await render(inspection, emitter(0.5, 2), "unlit")),
        reflected: (await render(dark, fabric("metal", "cloth")))[centre + 2]
          - (await render(dark, body("cloth", undefined, "metal", 3)))[centre + 2],
        layered: changes(layeredLamp, await render(inspection, source)),
        scaled: changes(dry, await render(inspection, satin, undefined, scaled)),
        satin: changes(plain, dry),
        trim: changes(await render(inspection, body("cloth", undefined, "metal", 3)),
          await render(inspection, fabric("metal", "cloth"))),
        skin: changes(await render(inspection, body("open", undefined, "flat", 3)),
          await render(inspection, fabric("flat", "open"))),
        local: lit[centre + 2] - dry[centre + 2],
        front: (await render(inspection, fabric("flat", "cloth", true, false, -0.22)))[centre + 2],
        rear: (await render(inspection, fabric("flat", "cloth", true, false, 0.22)))[centre + 2],
        remote: lit[centre + 4 * 50 + 2] - dry[centre + 4 * 50 + 2],
        alpha: veil[centre + 3],
        emitter: changes(await render(inspection, source), await render(dark, source)),
        inspection: changes(await render(inspection, satin, "unlit"), await render(inspection, fabric("flat", "cloth", true), "unlit")),
      };
    }

    async function fringeLayers() {
      const head = { forward: [0, -1, 0], right: [1, 0, 0] } as const;
      const side = { forward: [1, 0, 0], right: [0, 1, 0] } as const;
      const eyes = wornBy({ kind: "Eye" }, { eyeDetail: "cloth" });
      const face = wornBy({ kind: "Face", head }, { faceDistance: "open" });
      const under = (part: typeof eyes) => part.look.material({
        base: "colour", values: part.values, textures: part.textures, screen: part.screen,
      });
      const place = new Float32Array([0.38,0,0,0, 0,1,0,0, 0,0,1,0, 0,-0.09,0,1]);
      const draw = async (base: Material, axes: typeof head | typeof side, marked = true, show?: "unlit") => {
        const { look, screen, textures, values } = wornBy({ kind: "Hair", fringe: true, head: axes }, { light: "cloth" });
        const material = look.material({ base: "cloth", screen: marked ? screen : undefined, textures, values });
        const draws = [{ mesh: "panel", material: base }, { mesh: "panel", material, place }];
        if (!viewer.draw({ ...inspection, camera, show, draws })) throw Error("Incomplete layers");
        return (await viewer.capture())!.data;
      };
      const eye = under(eyes);
      const opaque = await draw({ ...eye, screen: undefined }, head);
      const skin = under(face);
      return {
        revealed: changes(opaque, await draw(eye, head)),
        profile: changes(opaque, await draw(eye, side)),
        shadow: changes(await draw(skin, head, false), await draw(skin, head)),
        inspection: changes(await draw(eye, head, true, "unlit"), await draw(eye, head, false, "unlit")),
      };
    }

    async function portraitMaterials() {
      texture("dark", [0, 0, 0, 255]);
      texture("red", [255, 0, 0, 255]);
      texture("green", [0, 255, 0, 255]);
      texture("blue", [0, 0, 255, 255]);
      texture("ice", [167, 216, 249, 255], true);
      texture("azure", [94, 165, 230, 255], true);
      texture("violet", [83, 54, 158, 255], true);
      const material = (kind: "Hair" | "Eye", map: string, base = "colour") => {
        const { look, values, textures } = wornBy({ kind }, kind === "Hair" ? { light: map } : { eyeDetail: map });
        return look.material({ base, values, textures });
      };
      const key = (x: number): Lighting => ({
        ...inspection, light: { ...inspection.light, key: { ...inspection.light.key, to: [x, 0, 1] } },
      });
      const room = key(0);
      const shade: Lighting = {
        ...room, light: { ...room.light, key: { ...room.light.key, colour: [0, 0, 0] } },
      };
      const skyResponse = async (kind: "Hair" | "Eye", map: string) => {
        const dark = await render(shade, material(kind, "dark"));
        const bright = await render(shade, material(kind, map));
        const blue = 4 * (96 * 192 + 96) + 2;
        return bright[blue] - dark[blue];
      };
      const rear: Lighting = {
        ...room, light: { ...room.light, key: { ...room.light.key, to: [0, 0, -1] } },
      };
      const hair = await render(room, material("Hair", "dark"));
      const eye = await render(room, material("Eye", "dark"));
      // This panel has V increasing upward. An iris puts high V below the pupil.
      const highV = 4 * (63 * 192 + 96);
      const lowV = 4 * (129 * 192 + 96);
      const plainIris = await render(shade, material("Eye", "dark"));
      const brightIris = await render(shade, material("Eye", "red"));
      const lift = (i: number) => brightIris[i] - plainIris[i];
      const rgb = (pixels: typeof part, i: number) => Array.from(pixels.subarray(i, i + 3));
      const centre = 4 * (96 * 192 + 96);
      // White albedo leaves the least room for a painted highlight.
      texture("white", [255, 255, 255, 255], true);
      texture("snow", [235, 235, 235, 255], true);
      const whiteLocks = async (room: Lighting, light?: string, hairScattering?: Vec3, base = "white") => {
        const { look, ...bindings } = wornBy({ kind: "Hair", hairScattering }, { light });
        const locks = look.material({ base, ...bindings });
        return rgb(await render(room, locks), centre);
      };
      const black: Vec3 = [0, 0, 0];
      const { daylight, indoor } = WUWA.environments;
      // A tone curve mixes channels. Isolate what shaded hair returns without grading.
      const ungraded = { ...rear, finish: {} };
      const whiteHair = {
        // Daylight shows pure white as white, so its hair is a little darker.
        plain: await whiteLocks(indoor, "dark"), accent: await whiteLocks(indoor, "red"),
        snow: await whiteLocks(daylight, "dark", undefined, "snow"), snowAccent: await whiteLocks(daylight, "red", undefined, "snow"),
        full: await whiteLocks(ungraded, "dark"), muted: await whiteLocks(ungraded, "dark", black),
        tinted: await whiteLocks(ungraded, "dark", [0, 0.5, 0.75]),
      };
      const violet = await render(shade, material("Eye", "red", "violet"));
      const sample = async (x: number) => {
        const frame = await render(key(x), material("Eye", "dark"));
        let peak = 0;
        for (let i = 64; i < 128; i++) {
          const index = 4 * (96 * 192 + i);
          if (frame[index + 2] > frame[peak + 2]) peak = index;
        }
        return peak / 4 % 192;
      };
      return {
        whiteHair,
        scaled: changes(hair, await render(room, material("Hair", "dark"), undefined, scaled)),
        pale: rgb(await render(WUWA.environments.daylight, material("Hair", "green", "ice")), centre),
        ribbon: rgb(await render(key(0), material("Hair", "green", "azure")), centre),
        irisDepth: [centre, highV].map(i => rgb(violet, i)[2]),
        irisArc: rgb(violet, highV),
        underLight: [lift(highV), lift(lowV)],
        eyeSky: await skyResponse("Eye", "blue"),
        hairSky: await skyResponse("Hair", "red"),
        gloss: changes(hair, await render(room, material("Hair", "green"))),
        unused: changes(hair, await render(room, material("Hair", "blue"))),
        sheen: changes(eye, await render(room, material("Eye", "red"))),
        rim: changes(eye, await render(room, material("Eye", "green"))),
        catchlight: changes(eye, await render(room, material("Eye", "blue"))),
        inspection: changes(unlit, await render(room, material("Eye", "red"), "unlit")),
        replay: changes(hair, await render(room, material("Hair", "dark"))),
        glints: [await sample(-0.45), await sample(0.45)],
      };
    }

    async function twoIrises() {
      // The second UV set lies inside the right half, so the left half shows if read. Red varies along V and
      // blue along U, so either shows if read there.
      const across = [0.55, 0.1, 0.95, 0.1, 0.95, 0.9, 0.55, 0.9];
      viewer.mesh("oneSet", panel);
      viewer.mesh("twoSets", { ...panel, uvs2: new Float32Array(across) });
      const side = 64;
      const sheet = (id: string, pixel: (u: number, v: number) => number[], srgb = false) => {
        const data = new Uint8Array(side * side * 4);
        for (let i = 0; i < side * side; i++) data.set([...pixel(i % side / side, Math.floor(i / side) / side), 255], i * 4);
        viewer.texture(id, { format: "rgba8", width: side, height: side, srgb, data });
      };
      const iris = [83, 54, 158];
      sheet("oneIris", () => iris, true);
      sheet("bothIrises", u => u < 0.5 ? [40, 150, 60] : iris, true);
      const detail = (green: (u: number) => number) => (u: number, v: number) => [220 * v, green(u), 255 * u];
      sheet("oneDetail", detail(() => 60));
      sheet("bothDetail", detail(u => u < 0.5 ? 255 : 60));
      const eye = (base: string, eyeDetail?: string, irises?: string) => {
        const { look, ...bindings } = wornBy({ kind: "Eye" }, { eyeDetail, irises });
        return look.material({ base, ...bindings });
      };
      const { daylight } = WUWA.environments;
      const on = (mesh: string, material: Material, show?: "unlit") => render(daylight, material, show, { mesh });
      const single = await on("twoSets", eye("oneIris", "oneDetail"));
      const both = eye("bothIrises", "bothDetail", "bothIrises");
      const unmarked = eye("bothIrises", "bothDetail");
      return {
        lit: changes(single, await on("twoSets", both)),
        unlit: changes(await on("twoSets", eye("oneIris"), "unlit"), await on("twoSets", both, "unlit")),
        plain: changes(await on("twoSets", eye("oneIris", undefined, "oneIris")), await on("twoSets", eye("bothIrises", undefined, "bothIrises"))),
        seam: changes(single, await on("twoSets", unmarked)),
        unread: changes(await on("oneSet", unmarked), await on("twoSets", unmarked)),
      };
    }

    const profile = await transition();
    const scenes = [];
    for (const room of Object.values(WUWA.environments)) {
      const first = await render(room, body());
      const { bloom } = room.finish;
      const plain = { ...room, finish: { tone: room.finish.tone, bloom } };
      const noGround: Lighting = { ...room, light: { ...room.light, ground: [0, 0, 0] } };
      const noFill: Lighting = {
        ...room, light: { ...room.light, fill: { ...room.light.fill, colour: [0, 0, 0] } },
      };
      scenes.push({
        ground: changes(first, await render(noGround, body())),
        fill: changes(first, await render(noFill, body())),
        tone: changes(first, await render({ ...room, finish: { ...room.finish, tone: true } }, body())),
        skin: changes(first, await render(plain, body())),
        cloth: changes(await render(room, body("cloth")), await render(plain, body("cloth"))),
        unlit: changes(unlit, await render(room, body(), "unlit")),
        replay: changes(first, await render(room, body())),
      });
    }
    return {
      details: await details(), regions: await regionTables(), costumes: await costumes(),
      scenes, colours, profile, face: await faceShadows(), portrait: await portraitMaterials(), fringe: await fringeLayers(), irises: await twoIrises(),
      count: part.filter((v, i) => i % 4 === 3 && v > 0).length,
      fitDifferences: changes(part, await render(inspection, fit)),
      scattering: changes(part, muted),
      greenOnSkin: changes(part, await render(inspection, body("soft"))),
      greenOnCloth: changes(cloth, await render(inspection, body("clothGreen"))),
      override: changes(cloth, await render(inspection, body("mask", { ...zero, source: 0 }))),
      normalDetail: changes(part, await render(inspection, body("mask", undefined, "flat"))),
      unlitDifferences: changes(unlit, await render(inspection, body("cloth"), "unlit")),
      glError: canvas.getContext("webgl2")!.getError(),
    };
  } finally { viewer.dispose(); }
}
Object.assign(window, { result: draw() });
