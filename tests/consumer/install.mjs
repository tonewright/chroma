import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const manifest = JSON.parse(readFileSync("package.json", "utf8"));
const peer = "@tonewright/scena";
assert.ok(manifest.peerDependencies[peer] && !manifest.peerDependenciesMeta?.[peer]?.optional,
  "Scena must be a required peer");

const scena = `github:tonewright/scena#v${manifest.peerDependencies[peer]}`;
const chroma = `github:tonewright/chroma#v${manifest.version}`;
const command = `npm install "${scena}" "${chroma}"`;
assert.ok(readFileSync("README.md", "utf8").includes(command), "Document both GitHub tags");

const dir = mkdtempSync(join(tmpdir(), "chroma-consumer-"));
const npm = process.env.npm_execpath;
const run = (...args) => execFileSync(process.execPath, args, { cwd: dir, stdio: "inherit" });
try {
  const name = execFileSync(process.execPath, [npm, "pack", "--silent", "--ignore-scripts", "--pack-destination", dir],
    { encoding: "utf8" }).trim();
  writeFileSync(join(dir, "package.json"), JSON.stringify({ private: true, type: "module" }));
  run(npm, "install", "--no-audit", "--no-fund", "--ignore-scripts", "--prefer-offline",
    "./" + name, manifest.devDependencies[peer]);
  copyFileSync(new URL("probe.mjs", import.meta.url), join(dir, "probe.mjs"));
  run("probe.mjs");

  const readme = readFileSync(join(dir, "node_modules/@tonewright/chroma/README.md"), "utf8");
  const samples = [...readme.replaceAll("\r\n", "\n").matchAll(/```ts\n([\s\S]*?)```/g)].map(match => match[1]);
  assert.ok(samples.length > 0, "Expected TypeScript examples in the installed README");
  writeFileSync(join(dir, "examples.mts"), samples.join("\n"));
  const compiler = fileURLToPath(new URL("./bin/tsc", import.meta.resolve("typescript/package.json")));
  run(compiler, "--strict", "--noEmit", "--module", "NodeNext", "--target", "ES2022", "examples.mts");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
