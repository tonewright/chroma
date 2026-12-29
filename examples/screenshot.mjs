import { build } from "esbuild";
import { chromium } from "playwright-core";

const { outputFiles } = await build({ entryPoints: ["examples/rooms.ts"], bundle: true, write: false });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1260, height: 420 } });
  await page.setContent('<body style="display:flex;margin:0">');
  await page.addScriptTag({ content: outputFiles[0].text });
  await page.evaluate(() => window.preview);
  await page.screenshot({ path: "docs/images/rooms.png" });
} finally {
  await browser.close();
}
