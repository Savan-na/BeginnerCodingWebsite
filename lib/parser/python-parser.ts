import type { Parser, Node } from "web-tree-sitter";
import type { CodeAnalysis, ParseDiagnostic } from "../contracts/analysis";
import { snapshotSyntax } from "./syntax-snapshot";
import type { SyntaxSnapshot } from "../contracts/semantic";
let parserPromise: Promise<Parser> | undefined;

async function initialise(): Promise<Parser> {
  const url = "/vendor/parser/web-tree-sitter.js";
  const binding = await import(/* webpackIgnore: true */ url) as typeof import("web-tree-sitter");
  await binding.Parser.init({ locateFile: () => "/vendor/parser/web-tree-sitter.wasm" });
  const language = await binding.Language.load("/vendor/parser/tree-sitter-python.wasm");
  const parser = new binding.Parser();
  parser.setLanguage(language);
  return parser;
}

export async function parsePythonStructure(source: string): Promise<SyntaxSnapshot> {
  if (new TextEncoder().encode(source).length > 50 * 1024) throw new Error("Source exceeds the parser's 50 KiB limit.");
  parserPromise ??= initialise().catch((error: unknown) => { parserPromise = undefined; throw error; });
  const parser = await parserPromise;
  const tree = parser.parse(source);
  if (!tree) throw new Error("Parser returned no syntax tree.");
  try { return snapshotSyntax(source, tree.rootNode); } finally { tree.delete(); }
}

export async function parsePython(source: string): Promise<CodeAnalysis> {
  if (new TextEncoder().encode(source).length > 50 * 1024) throw new Error("Source exceeds the parser's 50 KiB limit.");
  parserPromise ??= initialise().catch((error: unknown) => { parserPromise = undefined; throw error; });
  const parser = await parserPromise;
  const tree = parser.parse(source);
  if (!tree) throw new Error("Parser returned no syntax tree.");
  try {
    const diagnostics: ParseDiagnostic[] = [];
    let namedNodeCount = 0;
    const pending: Node[] = [tree.rootNode];
    while (pending.length) {
      const node = pending.pop()!;
      if (node.isNamed) namedNodeCount++;
      if (node.isError || node.isMissing) diagnostics.push({
        kind: node.isMissing ? "missing" : "error", message: node.isMissing ? `Expected ${node.type}` : "Incomplete or invalid Python syntax",
        start: node.startIndex, end: node.endIndex, line: node.startPosition.row + 1, column: node.startPosition.column + 1,
      });
      pending.push(...node.children);
    }
    return { source, syntaxState: !source.trim() ? "empty" : tree.rootNode.hasError ? "incomplete-or-invalid" : "parseable",
      diagnostics, rootType: tree.rootNode.type, rootExpression: tree.rootNode.toString().slice(0, 6000), namedNodeCount };
  } finally { tree.delete(); }
}
