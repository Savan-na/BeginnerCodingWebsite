import type { Node } from "web-tree-sitter";
import type { SyntaxNode, SyntaxSnapshot } from "../contracts/semantic";

/** Detach syntax evidence before the Wasm tree is deleted. No parser-owned nodes escape. */
export function snapshotSyntax(source: string, root: Node): SyntaxSnapshot {
  let count = 0;
  function copy(node: Node, field: string | null, depth: number): SyntaxNode {
    if (++count > 20_000 || depth > 128) throw new Error("Syntax snapshot limit exceeded");
    return {
      type: node.type, named: node.isNamed, field, hasError: node.hasError, missing: node.isMissing,
      range: { start: node.startIndex, end: node.endIndex, line: node.startPosition.row + 1, column: node.startPosition.column + 1 },
      children: node.children.map((child, index) => copy(child, node.fieldNameForChild(index), depth + 1)),
    };
  }
  return { source, root: copy(root, null, 0) };
}
