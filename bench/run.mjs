import { mkdir, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { run } from "../tools/browser.mjs";

function summary(batches) {
  const groups = new Map();
  for (const { name, motion, gpuMs } of batches) {
    const key = name + "/" + motion;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(...gpuMs);
  }
  return Object.fromEntries([...groups].map(([name, values]) => {
    values.sort((a, b) => a - b);
    const mid = Math.floor(values.length / 2);
    const medianMs = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
    return [name, { medianMs, p95Ms: values[Math.ceil(values.length * 0.95) - 1] }];
  }));
}

const hardware = process.argv.includes("--gpu");
const interactive = hardware && process.argv.includes("--interactive");
const mode = interactive ? "interactive" : "burst";
const size = hardware ? { width: 960, height: 720 } : { width: 320, height: 240 };
await run(hardware ? "CHARACTER_BENCH" : "CHARACTER_CHECK", async (page, context) => {
  const bundle = await build({ entryPoints: ["bench/page.ts"], bundle: true, write: false });
  await page.setContent("<style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>");
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const result = await page.evaluate(args => window.measure(args.hardware, args.interactive), { hardware, interactive });
  if (!hardware) return;
  await mkdir("local/bench", { recursive: true });
  const suffix = interactive ? "-interactive" : "";
  const file = "local/bench/character-" + process.platform + suffix + ".json";
  await writeFile(file, JSON.stringify({ ...context, mode, summary: summary(result.batches), ...result }, null, 2) + "\n");
  return { mode, file };
}, size);
