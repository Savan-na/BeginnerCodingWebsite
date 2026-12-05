import { describe, expect, it } from "vitest";
import { clampPanelSize, minimumEditor, panelLimits, readPanelSizes } from "../../lib/presentation/panel-layout";

describe("workspace region sizes", () => {
  it("clamps to each region's limits", () => {
    expect(clampPanelSize("problem", 10)).toBe(panelLimits.problem.min);
    expect(clampPanelSize("problem", 5000)).toBe(panelLimits.problem.max);
    expect(clampPanelSize("panel", 300)).toBe(300);
    expect(clampPanelSize("plan", Number.NaN)).toBe(panelLimits.plan.min);
  });
  it("never squeezes the editor below its minimum", () => {
    expect(clampPanelSize("problem", 600, 900)).toBe(900 - minimumEditor.width);
    expect(clampPanelSize("panel", 600, 500)).toBe(500 - minimumEditor.height);
    // With no room at all, the region still keeps its own minimum.
    expect(clampPanelSize("plan", 400, 50)).toBe(panelLimits.plan.min);
  });
  it("drops missing or malformed stored sizes so the default layout applies", () => {
    expect(readPanelSizes(null)).toEqual({});
    expect(readPanelSizes("{not json")).toEqual({});
    expect(readPanelSizes(JSON.stringify({ problem: "wide", plan: null }))).toEqual({});
    expect(readPanelSizes(JSON.stringify({ problem: 9999, panel: 200, other: 5 }))).toEqual({ problem: panelLimits.problem.max, panel: 200 });
  });
});
