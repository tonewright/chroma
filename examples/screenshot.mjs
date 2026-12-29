import { mkdir } from "node:fs/promises";
import { build } from "esbuild";
import { run } from "../tools/browser.mjs";

await run("ROOMS_EXAMPLE", async page => {
  const { outputFiles } = await build({ entryPoints: ["examples/rooms.ts"], bundle: true, write: false });
  await page.setContent('<body style="display:flex;margin:0;background:radial-gradient(ellipse at 50% 45%,#202842,#060915 60%,#02040a)">');
  await page.addScriptTag({ content: outputFiles[0].text });
  const names = await page.evaluate(async () => (await window.preview).rooms.map(room => room.name));
  await mkdir("local", { recursive: true });
  for (const [index, name] of names.entries()) {
    await page.evaluate(async i => {
      const { draw, rooms } = await window.preview;
      draw(rooms[i]);
    }, index);
    await page.screenshot({ path: "local/" + name.toLowerCase() + ".png" });
  }
}, { width: 1200, height: 640 });
