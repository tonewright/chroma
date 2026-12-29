import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import ts from "typescript";

const read = file => readFileSync(file, "utf8");

test("library modules depend only on each other and Scena's public entry point", () => {
  const edges = new Map();
  for (const file of readdirSync("src", { recursive: true }).filter(file => file.endsWith(".ts"))) {
    const path = resolve("src", file);
    const imports = ts.preProcessFile(read(path)).importedFiles.map(item => item.fileName);
    const dependencies = [];
    for (const id of imports) {
      if (id === "@tonewright/scena") continue;
      assert.match(id, /^\.\.?\//, file);
      dependencies.push(resolve(dirname(path), id.replace(/\.js$/, ".ts")));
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

test("README snippets typecheck against the package exports", () => {
  const source = [...read("README.md").replaceAll("\r\n", "\n").matchAll(/```ts\n([\s\S]*?)```/g)].map(match => match[1]).join("\n");
  assert.ok(source.length > 0);
  const file = resolve("readme-example.ts");
  const options = { module: ts.ModuleKind.NodeNext, target: ts.ScriptTarget.ES2022, strict: true, noEmit: true };
  const host = ts.createCompilerHost(options);
  const load = host.readFile;
  host.readFile = path => resolve(path) === file ? source : load(path);
  const program = ts.createProgram([file], options, host);
  const errors = ts.getPreEmitDiagnostics(program);
  assert.equal(errors.length, 0, ts.formatDiagnostics(errors, host));
});

test("documentation links point to files in the checkout", () => {
  const markdown = list => list.filter(path => path.endsWith(".md"));
  for (const file of [...markdown(readdirSync(".")), ...markdown(readdirSync("docs")).map(name => "docs/" + name)]) {
    for (const [, target] of read(file).matchAll(/(?:\]\(|(?:href|src)=")([^"#)]+)/g)) {
      if (/^https?:/.test(target)) continue;
      assert.ok(existsSync(resolve(dirname(file), target)), `${file} links to ${target}`);
    }
  }
});
