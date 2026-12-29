import { mkdir } from "node:fs/promises";
import { build } from "esbuild";
import { run } from "../tools/browser.mjs";

await run("ROOMS_EXAMPLE", async page => {
  const { outputFiles } = await build({ entryPoints: ["examples/rooms.ts"], bundle: true, write: false });
  await page.setContent('<body style="display:flex;margin:0;background:radial-gradient(ellipse at 50% 45%,#202842,#060915 60%,#02040a)">');
  await page.addScriptTag({ content: outputFiles[0].text });
  const names = await page.evaluate(async () => Object.keys((await window.preview).environments));
  await mkdir("local", { recursive: true });
  await page.screenshot({ path: "local/rooms.png" });
  for (const name of names) {
    await page.evaluate(async key => {
      const { draw, environments } = await window.preview;
      draw(environments[key]);
    }, name);
    await page.screenshot({ path: "local/" + name + ".png" });
  }
}, { width: 1200, height: 640 });
