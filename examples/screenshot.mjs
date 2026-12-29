import { mkdir } from "node:fs/promises";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const { outputFiles } = await build({ entryPoints: ["examples/rooms.ts"], bundle: true, write: false });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1200, height: 640 } });
  await page.setContent('<body style="display:flex;margin:0;background:radial-gradient(ellipse at 50% 45%,#202842,#060915 60%,#02040a)">');
  await page.addScriptTag({ content: outputFiles[0].text });
  await page.evaluate(async () => { await window.preview; });
  await mkdir("local", { recursive: true });
  await page.screenshot({ path: "local/rooms.png" });
} finally {
  await browser.close();
}
