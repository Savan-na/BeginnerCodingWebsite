import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { FEATURE_STAGES } from "../../features/homepage/feature-demos";

// Decision 0011 §3 (PROMPTS 46–48): the homepage's scripted feature demos.
describe("homepage feature demos", () => {
  const features = FEATURE_STAGES.flatMap((s) => s.features);

  it("has three stages with three features each, in learning order", () => {
    expect(FEATURE_STAGES.map((s) => s.name)).toEqual(["Basics", "Combined", "Advanced"]);
    expect(FEATURE_STAGES.map((s) => s.features.length)).toEqual([3, 3, 3]);
  });

  it("every beat's pointer target is on screen at that beat", () => {
    for (const f of features) f.beats.forEach((beat, pos) => {
      if (!beat.to) return;
      expect(renderToStaticMarkup(f.demo(pos)), `${f.id} beat ${pos} → ${beat.to}`).toContain(`data-at="${beat.to}"`);
    });
  });

  it("the final picture shows each demo's result with numbered step markers", () => {
    const end = (id: string) => { const f = features.find((x) => x.id === id)!; return renderToStaticMarkup(f.demo(f.beats.length - 1)); };
    for (const f of features) expect(end(f.id), f.id).toContain("demo-mark");
    expect(end("two-checks")).toContain("✓ Rule used");
    expect(end("hint-next")).toContain("code unchanged");
    expect(end("think")).toContain("✓ Correct order");
    expect(end("tests")).toContain("✓ Test cases: all 3 pass");
  });

  it("Hint never changes the code and Next Step adds exactly one line", () => {
    const f = features.find((x) => x.id === "hint-next")!;
    const lines = (pos: number) => (renderToStaticMarkup(f.demo(pos)).match(/<li/g) ?? []).length;
    expect(lines(3)).toBe(lines(0));
    // One new line: the for header, which arrives with its pass placeholder body as in the workspace.
    expect(lines(4)).toBe(lines(0) + 2);
    expect(renderToStaticMarkup(f.demo(4))).toContain("data-placeholder");
  });

  it("the demos are pictures only: no Python, storage or learning policy", () => {
    const imports = ["features/homepage/feature-demos.tsx", "features/homepage/demo-player.tsx", "features/homepage/stage-carousel.tsx"]
      .flatMap((p) => readFileSync(p, "utf8").split("\n").filter((l) => l.startsWith("import "))).join("\n");
    expect(imports).not.toMatch(/worker|runtime|persistence|evidence|assistance|step-engine|next-action|session/);
  });
});
