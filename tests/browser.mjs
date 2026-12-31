import { build } from "esbuild";
import { run } from "../tools/browser.mjs";
import assert from "node:assert/strict";

await run("WEBGL_CHECK", async page => {
  const { outputFiles } = await build({
    entryPoints: ["tests/render.ts"], bundle: true, write: false, format: "iife",
  });
  await page.setContent('<canvas width="192" height="192" style="width:192px;height:192px"></canvas>');
  await page.addScriptTag({ content: outputFiles[0].text });
  const result = await page.evaluate(() => window.result);
  assert.equal(result.glError, 0, "WebGL error after material draws");
  const { portrait, face, fringe, costumes, regions, irises } = result;
  assert.equal(result.details.hidden, false, "Zero mask alpha must hide a bright texture");
  assert.equal(result.details.opaque, 0, "Full coverage must preserve the lit body");
  assert.ok(result.details.pigment > 0, "Pigment must attenuate painted highlights");
  assert.equal(result.details.held, 0, "Pigment must leave unpainted green light-map areas unchanged");
  assert.equal(result.details.bright, 0, "A bright tint must not amplify painted highlights");
  assert.equal(result.details.ink, 0, "Atlas RGB must not tint a resting mark");
  assert.equal(regions.full, 0, "Full region strength must match the default highlight");
  assert.ok(regions.short > 0, "Missing region slots must suppress highlights");
  assert.equal(regions.second, 0, "The light map must select the upper region");
  assert.equal(regions.replay, 0, "Unbinding the region table must restore the default");
  assert.equal(costumes.layered, 0, "A neutral scene layer must preserve emission");
  assert.equal(costumes.scaled, 0, "Placement scale must preserve the weave");
  assert.equal(portrait.scaled, 0, "Placement scale must not change hair");
  assert.ok(costumes.satin && costumes.trim, "Fabric must respond on both textile and trim");
  assert.ok(costumes.core > 5, "Emissive cores should add light independently of the key");
  assert.ok(costumes.reflected > 5, "Polished trim should reflect sky light even with the key off");
  assert.ok(costumes.front > costumes.rear + 5, "Receiver orientation must attenuate light across a fold");
  assert.ok(costumes.local > 5 && costumes.remote === 0, "Spill must stop at its radius");
  assert.ok(costumes.alpha > 0 && costumes.alpha < 255, "Sheer fabric should preserve partial coverage");
  for (const control of ["skin", "emitter", "inspection", "tips", "unlitCore"]) assert.equal(costumes[control], 0, "costumes " + control);
  assert.ok(fringe.revealed > 0, "Front hair should reveal part of a marked iris");
  assert.ok(fringe.shadow > 0, "A foreground lock should shade a mapped face");
  assert.equal(fringe.profile, 0, "The iris must stay covered in profile");
  assert.equal(fringe.inspection, 0, "Inspection should preserve the original coverage");
  for (const effect of ["sheen", "rim", "catchlight"]) assert.ok(portrait[effect] > 0, effect);
  for (const control of ["inspection", "replay", "unused", "gloss"]) assert.equal(portrait[control], 0, "portrait " + control);
  for (const view of ["lit", "unlit", "plain"]) assert.equal(irises[view], 0, `An eye must take its own half of two irises and nothing else from it: ${view}`);
  assert.ok(irises.seam > 0, "Unmarked, a sheet of two irises must show both");
  assert.equal(irises.unread, 0, "An unmarked eye must not read the second UV set");
  assert.ok(portrait.glints[0] < 96 && portrait.glints[1] > 96, "The key reflection must track the light");
  const [red, green, blue] = portrait.ribbon;
  assert.ok(blue > red + 65 && green > red + 30, "Lit hair should preserve its blue pigment");
  const [coolRed, coolGreen, coolBlue] = portrait.pale;
  assert.ok(coolGreen > coolRed + 15 && coolBlue > coolGreen + 10, "The key should leave pale cyan its hue");
  const locks = portrait.whiteHair;
  assert.ok(locks.plain[1] < 240 && locks.accent[1] > locks.plain[1], "White hair should leave room for painted highlights");
  assert.ok(locks.snow[1] < 250 && locks.snowAccent[1] > locks.snow[1] + 4, "Pale hair should keep painted highlights in Daylight");
  assert.ok(locks.muted[1] < locks.tinted[1] && locks.tinted[1] < locks.full[1], "Hair should respect the scattering fraction");
  assert.equal(locks.tinted[0], locks.muted[0], "Zero scattering should suppress the red return");
  assert.equal(locks.tinted[2], locks.full[2], "An omitted fraction should return a cool grey");
  const [pupil, arc] = portrait.irisDepth;
  assert.ok(pupil < 100 && arc > pupil + 90, "The recessed pupil must stay dark under a bright lower arc");
  const [irisRed, , irisBlue] = portrait.irisArc;
  assert.ok(irisBlue > 170 && irisBlue > irisRed + 60, "A shaded iris should retain a bright, coloured lower arc");
  const [lower, upper] = portrait.underLight;
  assert.ok(lower > upper + 5, "Sky light through a mapped iris should favour the lower arc");
  assert.ok(portrait.eyeSky > 5 && portrait.hairSky > 0, "Painted highlights should remain with the key off");
  assert.ok(face.bounce[0] > face.bounce[1] && face.bounce[1] > 0, "Ground light should add a warm return in shade");
  assert.ok(face.cheekRight < -5 && face.cheekLeft > 5, "A cheek accent should follow the shadow side");
  assert.equal(face.cheekRear, 0, "A rear key should leave the cheek in shade");
  assert.ok(face.rimRight > 5 && face.rimLeft < -5, "A low key behind the face must pick out the lit side of a raised feature");
  assert.ok(face.noseRight > 5 && face.noseLeft < -5, "The secondary threshold must follow the side of the key");
  const depth = face.noseRight / face.right;
  assert.ok(depth > 0.6 && depth < 1, "The nose should cast a distinct, partial shadow on lit skin");
  assert.ok(face.ripple <= 4, "One-code steps must not turn into visible bands on the cheek");
  assert.ok(face.variation <= 2 && face.spread <= 5, "A painted face must not pick up a second geometric terminator");
  const [dark, edge, lit] = face.crossing;
  assert.ok(dark + 5 < edge && edge + 5 < lit, "The painted threshold must have a soft transition");
  assert.ok(face.right > 0 && face.left < 0, "Crossing the face must exchange the lit and shaded sides");
  assert.ok(face.head > 0, "Turning the head must move the shadow with a fixed key");
  for (const control of ["frontal", "disabled", "overhead", "excluded", "unlit", "replay"]) assert.equal(face[control], 0, "face " + control);
  assert.ok(result.count > 1000, "The preview must cover part of the panel");
  assert.equal(new Set(result.colours).size, 3, "Distinct preset colours");
  assert.equal(result.fitDifferences, 0, "Fit and part selection must agree on every RGBA byte");
  const { widths, withoutKey, metal, skinStep, clothStep } = result.profile;
  assert.equal(withoutKey, 0, "Scattering must vanish when the key is black");
  assert.ok(skinStep > 0 && skinStep < clothStep, "Skin must soften the cel boundary");
  assert.equal(metal, 0, "A fully metallic texel must suppress skin scattering");
  assert.ok(widths[0] > widths[1] && widths[1] > widths[2] && widths[2] > 0,
    "Scattering must reach farthest in red and least in blue");
  assert.ok(result.scattering > 0, "Scattering must change the transition");
  assert.ok(result.greenOnSkin > 0, "The ramp weight must affect skin");
  assert.equal(result.greenOnCloth, 0, "Skin ramp weight must leave cloth alone");
  assert.equal(result.override, 0, "A constant zero skin fraction must override the mask");
  assert.ok(result.normalDetail > 0, "The normal map must reach the lit surface");
  assert.equal(result.unlitDifferences, 0, "Texture inspection must ignore the mask");
  assert.equal(result.scenes.length, 2, "Scene environment count");
  for (const scene of result.scenes) {
    assert.ok(scene.ground > 0, "Ground light must reach the skin");
    assert.ok(scene.fill > 0, "Indirect fill must reach the skin");
    assert.ok(scene.tone > 0, "A room must choose its own tone curve");
    assert.equal(scene.unlit, 0, "Scene grading must leave inspection colours alone");
    assert.equal(scene.replay, 0, "Restoring scene lighting must reproduce every byte");
  }
  const [, graded] = result.scenes;
  assert.ok(graded.skin > 0 && graded.cloth > 0, "Indoor's grading must affect both skin and cloth");
  const example = await build({ entryPoints: ["examples/rooms.ts"], bundle: true, write: false });
  await page.setContent('<style>canvas{width:360px;height:192px}</style><body></body>');
  await page.addScriptTag({ content: example.outputFiles[0].text });
  const effects = await page.evaluate(async () => {
    const { draw, capture, rooms } = await window.preview;
    const [, indoor, room] = rooms;
    const shot = async (preset, angle = 0, light = preset.light) => {
      draw(preset, angle, light);
      const frame = await capture();
      return frame.data;
    };
    const bare = await shot({ ...room, finish: {} });
    async function spill(halo) {
      const frame = await shot({ ...room, finish: { bloom: { ...room.finish.bloom, threshold: 0.1, halo } } });
      let count = 0;
      for (let i = 3; i < bare.length; i += 4) if (!bare[i] && frame[i]) count++;
      return count;
    }
    const exterior = await spill(room.finish.bloom.halo);
    const control = await spill(1);
    const highlights = [];
    for (const preset of [indoor]) {
      const finish = { ...preset.finish, exposure: preset.finish.exposure + 1.25 };
      const bright = await shot({ ...preset, finish });
      const dry = await shot({ ...preset, finish: { ...finish, bloom: undefined } });
      let interior = 0, spill = 0;
      for (let i = 3; i < dry.length; i += 4) {
        if (!dry[i] && bright[i]) spill++;
        if (dry[i] === 255 && bright[i - 3] > dry[i - 3]) interior++;
      }
      highlights.push({ interior, spill });
    }
    const first = await shot(room);
    function difference(left, right) {
      let count = 0, peak = 0;
      for (let i = 0; i < left.length; i++) {
        const delta = Math.abs(left[i] - right[i]);
        if (delta) count++;
        peak = Math.max(peak, delta);
      }
      return { count, peak };
    }
    const changed = next => difference(first, next).count;
    const repeat = difference(first, await shot(room));
    function withValues(values) {
      const scene = Object.fromEntries(Object.entries(room.scene).map(([k, v]) => [k, { ...v, ...values }]));
      return { ...room, scene };
    }
    const rim = changed(await shot(withValues({ rim_strength: 0 })));
    const noReach = await shot(withValues({ contact_reach: 0 }));
    const noContact = await shot(withValues({ contact_strength: 0 }));
    const contact = changed(noContact);
    const isolated = difference(noReach, noContact);
    const turned = changed(await shot(room, -0.15));
    const key = { ...room.light.key, to: [-0.65, 0.4, 0.53] };
    const relit = changed(await shot(room, 0, { ...room.light, key }));
    return { highlights, exterior, control, rim, isolated, contact, turned, relit, repeat, replay: difference(first, await shot(room)) };
  });
  for (const effect of ["rim", "contact", "turned", "relit"]) assert.ok(effects[effect] > 0, effect);
  for (const { interior, spill } of effects.highlights) {
    assert.ok(interior > 0, "Bright material must bloom");
    assert.equal(spill, 0, "Scene bloom must stay inside the silhouette");
  }
  assert.ok(effects.control > 0, "The bright fixture must be able to produce an outer halo");
  assert.equal(effects.exterior, 0, "Bloom must leave the empty background transparent");
  const checks = { repeat: "Repeated draw", isolated: "Contact isolation", replay: "Restored scene" };
  for (const [name, label] of Object.entries(checks)) {
    const { count, peak } = effects[name];
    assert.equal(count, 0, `${label} differs in ${count} channel(s), peak delta ${peak}.`);
  }

  const second = await build({ entryPoints: ["tests/zzz.ts"], bundle: true, write: false, format: "iife" });
  await page.addScriptTag({ content: second.outputFiles[0].text });
  const zzz = await page.evaluate(() => window.zzz);
  assert.equal(zzz.glError, 0, "WebGL error after ZZZ draws");
  assert.deepEqual(zzz.shades, [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1]], "Light-map red must pick the slot");
  assert.ok(zzz.blends.every(n => n !== 0) && new Set(zzz.blends).size === 3, "Each matcap blend must have its own result");
  assert.equal(zzz.masked, 0, "The material map's blue must mask the matcap");
  assert.ok(zzz.spots[0] >= 0 && zzz.spots[1] > zzz.spots[0] + 1000, "A larger spot must widen the highlight");
  const [glow, apart, shared] = zzz.glow;
  assert.ok(glow > 0 && apart > 0, "Emission must not need the key light");
  assert.equal(shared, 0, "A matcap must hold the low end of a mask it shares with the glow");
  assert.ok(zzz.refracted[0] > zzz.refracted[1], "A refracted matcap must follow its offset, even without a repeat");
  assert.ok(zzz.unmapped[1] > zzz.unmapped[0] + 10, "Off the map, the second UVs must hold an angle for each side");
  assert.equal(zzz.headless, 0, "A face map without head axes must leave the rounded face");
  assert.ok(zzz.nose[0] < zzz.nose[1] - 20, "A nose line must show from the front only");
  const [rightLit, rightDark, leftDark, leftLit] = zzz.faces;
  assert.ok(rightLit > rightDark + 10 && leftLit > leftDark + 10, "A face map must mirror as the key crosses the nose");
  assert.ok(zzz.iris[1] > 0 && zzz.iris[0] === 0, "Vertex red must pick the palette colour row by row");
  assert.ok(zzz.inside[0][0] > zzz.inside[0][2] && zzz.inside[1][2] > zzz.inside[1][0], "A double-sided back must read the second UVs");
  assert.equal(zzz.replay, 0, "A repeated ZZZ draw must match");

  const third = await build({ entryPoints: ["tests/cylinder.ts"], bundle: true, write: false, format: "iife" });
  await page.setContent('<canvas width="192" height="192" style="width:192px;height:192px"></canvas>');
  await page.addScriptTag({ content: third.outputFiles[0].text });
  const { rim, skin, hair, noon, glError } = await page.evaluate(() => window.cylinder);
  assert.equal(glError, 0, "WebGL error after cylinder draws");
  const near = (left, right, most) => left.slice(0, 3).every((v, i) => Math.abs(v - right[i]) <= most);

  for (const { reach } of [rim.left, rim.right, rim.hair]) assert.ok(reach >= 0 && reach <= 7, "A rim must stay at the silhouette");
  assert.ok(rim.left.left > 2 * rim.left.right, "A rim must favour the left when the key is there");
  for (const { left, right } of [rim.right, rim.hair]) assert.ok(right > 2 * left, "A rim must favour the right when the key is there");
  assert.equal(rim.back, 0, "A rim must not take the back light's colour");
  assert.ok(rim.zzz.cloth.band >= 0 && rim.zzz.skin.band > rim.zzz.cloth.band + 1 && rim.zzz.skin.band <= 8, "A ZZZ rim must reach further over skin than cloth");

  const redness = ([r, g]) => r / g;
  for (const { right, lit, shade } of [skin.body, skin.face, skin.mapped]) {
    assert.ok(Math.abs(right[1] - lit[1]) <= 2, "Skin must stay flat in the key");
    assert.ok(lit[2] < lit[1] && lit[2] > 0.8 * lit[1], "Lit skin must keep its cream");
    assert.ok(redness(shade) > 1.03 * redness(lit), "Shaded skin must be redder than lit skin");
    assert.ok(shade[2] >= shade[1] && shade[2] <= shade[1] + 8, "Shaded skin must be rose, with as much blue as green, not brown");
    assert.ok(near(lit, skin.body.lit, 3) && near(shade, skin.body.shade, 3), "Skin must look the same on every part");
  }
  for (const { right, lit } of [skin.cherry, skin.iris]) assert.ok(right[0] > lit[0] + 4, "Warm cloth and brown eyes must not take the flat light of skin");
  assert.ok(redness(skin.blond.shade) < redness(skin.blond.lit), "Warm hair must not take the shade of skin");

  for (const { cloth, hair: locks } of [hair.daylight, hair.neutral]) {
    assert.ok(Math.abs(locks.right[1] - locks.lit[1]) <= 2, "Hair must stay flat in the key");
    assert.ok(Math.abs(locks.lit[1] - cloth.lit[1]) <= 8, "Hair must be as bright as cloth of its colour");
  }
  assert.ok(hair.dark.facing > hair.pale.facing + 20 && hair.pale.facing > 5, "A painted highlight must show most on dark hair");
  assert.ok(hair.dark.turned < hair.dark.facing - 5, "A painted highlight must close in as the surface turns away");
  assert.ok(hair.held > hair.reach + 5, "Green must hold a lock in the light");

  // The painted colours are (231, 196, 188) and 170 in sRGB.
  const [noonRed, noonGreen, noonBlue] = noon.skin.lit;
  assert.ok(noonRed > 235 && noonRed < 255 && Math.abs(noonGreen - 196) <= 8 && Math.abs(noonBlue - 188) <= 8, "Daylight must show lit skin about as painted, a little warmer");
  for (const { lit } of [noon.cloth, noon.hair]) assert.ok(near(lit, [170, 170, 170], 8), "Daylight must show lit cloth and hair as painted");
  assert.ok(noon.skin.shade[0] > 175 && noon.skin.shade[0] < 205 && noon.skin.shade[0] > noon.skin.shade[1] + 30, "Daylight must keep the shade of skin light and rose");
  assert.ok(noon.glow.lit[2] >= 250 && noon.glow.lit[1] < 230 && noon.glow.lit[0] < 180, "A bright blue must stay blue in Daylight, not clip to cyan");
});
