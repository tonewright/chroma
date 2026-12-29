import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { API } from "typescript/sync";

const read = file => readFileSync(file, "utf8");

test("library modules depend only on each other and Scena's public entry point", t => {
  const api = new API();
  t.after(() => api.close());
  const edges = new Map();
  for (const file of readdirSync("src", { recursive: true }).filter(file => file.endsWith(".ts"))) {
    const path = resolve("src", file);
    const parsed = api.createSourceFile(path, read(path));
    const imports = parsed.sourceFile.imports.map(specifier => specifier.text);
    parsed.dispose();
    const dependencies = [];
    for (const id of imports) {
      if (id === "@tonewright/scena") continue;
      assert.match(id, /^\.\.?\//, file);
      dependencies.push(resolve(dirname(path), id.replace(/\.js$/, ".ts")));
      // What two games share belongs above both.
      assert.ok(!/^\.\.\/(wuwa|zzz)\//.test(id), `${file} reaches into another game: ${id}`);
    }
    edges.set(path, dependencies);
  }

  const done = new Set();
  const active = new Set();
  function visit(path) {
    if (done.has(path)) return;
    assert.ok(edges.has(path), `Outside the library: ${path}`);
    assert.ok(!active.has(path), `Import cycle at ${path}`);
    active.add(path);
    edges.get(path).forEach(visit);
    active.delete(path);
    done.add(path);
  }
  edges.forEach((_, path) => visit(path));
});

test("documentation links point to files in the checkout", () => {
  const files = [".", "docs", "bench"].flatMap(dir =>
    readdirSync(dir).filter(name => name.endsWith(".md")).map(name => resolve(dir, name)));
  for (const file of files) {
    for (const [, target] of read(file).matchAll(/(?:\]\(|(?:href|src)=")([^"#)]+)/g)) {
      if (/^https?:/.test(target)) continue;
      assert.ok(existsSync(resolve(dirname(file), target)), `${file} links to ${target}`);
    }
  }
});
