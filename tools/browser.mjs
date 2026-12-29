import { chromium } from "playwright-core";

const MAX_MESSAGE = 160;

/** Use the same pinned browser and backend for the fixtures and example. */
export async function run(code, draw, viewport) {
  const hardware = process.argv.includes("--gpu");
  const args = hardware
    ? ["--enable-gpu", "--ignore-gpu-blocklist", "--disable-software-rasterizer"]
    : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  if (hardware && process.platform === "linux") args.push("--ozone-platform=x11", "--use-gl=angle", "--use-angle=gl");
  let renderer, version, report;
  try {
    const browser = await chromium.launch({ channel: hardware ? "chromium" : undefined, args });
    try {
      version = browser.version();
      const page = await browser.newPage({ offline: true, viewport });
      let failure;
      page.on("pageerror", error => { failure ??= error; });
      page.on("console", line => {
        if (line.type() === "error") failure ??= new Error(line.text());
      });
      renderer = await page.evaluate(() => {
        const gl = document.createElement("canvas").getContext("webgl2");
        const info = gl?.getExtension("WEBGL_debug_renderer_info");
        if (!info) throw Error("WebGL 2 renderer unavailable.");
        return gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
      });
      if (hardware && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) {
        throw Error("Hardware requested but a software renderer was selected.");
      }
      if (!hardware && !/swiftshader/i.test(renderer)) throw Error("Expected SwiftShader.");
      report = await draw(page, { version, renderer });
      if (failure) throw failure;
    } finally {
      await browser.close();
    }
    console.log(JSON.stringify({ level: "info", source: "chroma", code, message: "Render complete.", version, renderer, ...report }));
  } catch (error) {
    const line = error instanceof Error ? error.message.trim().split(/[\r\n]/, 1)[0] : "Render failed.";
    const message = line.startsWith("browserType.launch:")
      ? "Cannot launch Chromium. Run npx playwright-core install chromium."
      : line.slice(0, MAX_MESSAGE);
    console.error(JSON.stringify({ level: "error", source: "chroma", code: code + "_FAILED", message, version, renderer }));
    process.exitCode = 1;
  }
}
