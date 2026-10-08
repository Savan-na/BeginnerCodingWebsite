import { mkdir, copyFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "esbuild";

// Generated assets stay local to this origin; no CDN or runtime package install.
const root = process.cwd();
async function copy(from, to) {
  const target = resolve(root, to);
  await mkdir(resolve(target, ".."), { recursive: true });
  await copyFile(resolve(root, from), target);
}
for (const name of ["web-tree-sitter.js", "web-tree-sitter.wasm", "LICENSE"]) {
  await copy(`node_modules/web-tree-sitter/${name}`, `public/vendor/parser/${name}`);
}
await copy("node_modules/tree-sitter-python/tree-sitter-python.wasm", "public/vendor/parser/tree-sitter-python.wasm");
await copy("node_modules/tree-sitter-python/LICENSE", "public/vendor/parser/PYTHON-GRAMMAR-LICENSE");
for (const name of await readdir(resolve(root, "node_modules/pyodide"))) {
  if (/\.(mjs|wasm|zip|json)$/.test(name)) await copy(`node_modules/pyodide/${name}`, `public/vendor/pyodide/${name}`);
}
await copy("node_modules/monaco-editor/LICENSE", "public/vendor/monaco/LICENSE");
await Promise.all([
  build({ entryPoints: ["lib/persistence/cloud/sync-browser.ts"], outfile: "public/vendor/persistence/sync.js", bundle: true, format: "esm", platform: "browser", target: "es2022" }),
  build({ entryPoints: ["features/next-step/learner-browser.ts"], outfile: "public/vendor/analysis/learner.js", bundle: true, format: "esm", platform: "browser", target: "es2022" }),
  build({ entryPoints: ["features/next-step/application-browser.ts"], outfile: "public/vendor/analysis/application.js", bundle: true, format: "esm", platform: "browser", target: "es2022" }),
  build({ entryPoints: ["lib/step-engine/planner-browser.ts"], outfile: "public/vendor/analysis/planner.js", bundle: true, format: "esm", platform: "browser", target: "es2022" }),
  build({ entryPoints: ["lib/step-engine/next-action-browser.ts"], outfile: "public/vendor/analysis/next-action.js", bundle: true, format: "esm", platform: "browser", target: "es2022" }),
  build({ entryPoints: ["lib/step-engine/browser.ts"], outfile: "public/vendor/analysis/semantic.js", bundle: true, format: "esm", platform: "browser", target: "es2022" }),
  build({ entryPoints: ["features/code-editor/monaco-entry.ts"], outfile: "public/vendor/monaco/editor.js", bundle: true, format: "esm", platform: "browser", target: "es2022", minify: true, loader: { ".ttf": "file" } }),
  build({ entryPoints: ["node_modules/monaco-editor/esm/vs/editor/editor.worker.js"], outfile: "public/vendor/monaco/editor.worker.js", bundle: true, format: "esm", platform: "browser", target: "es2022", minify: true }),
  build({ entryPoints: ["workers/python.worker.ts"], outfile: "public/workers/python.worker.js", bundle: true, format: "esm", platform: "browser", target: "es2022", loader: { ".py": "text" } }),
]);
await writeFile("public/vendor/README.txt", "Generated from package-lock.json by npm run assets. Do not edit.\n");
console.log("Prepared local Monaco, Tree-sitter/Python Wasm, and Pyodide worker assets.");
