import { describe, expect, it } from "vitest";
import { guidedState } from "../../features/problem/guided-focus";

// Guided focus (decision 0008 §4, PROMPTS 24–25). Presentation only.
describe("guided focus", () => {
  const combined = ["anatomy", "rules", "plan", "code"];
  it("always highlights the problem, and cues the first area to choose", () => {
    expect(guidedState(combined, null, false)).toEqual({ lit: ["problem"], next: "anatomy" });
  });
  it("highlights the area chosen last and cues the next one in order", () => {
    expect(guidedState(combined, "anatomy", false)).toEqual({ lit: ["problem", "anatomy"], next: "rules" });
    expect(guidedState(combined, "plan", false)).toEqual({ lit: ["problem", "plan"], next: "code" });
  });
  it("keeps the code area highlighted once it has been chosen", () => {
    expect(guidedState(combined, "code", true)).toEqual({ lit: ["problem", "code"], next: undefined });
    expect(guidedState(combined, "rules", true)).toEqual({ lit: ["problem", "rules", "code"], next: "plan" });
    expect(guidedState(combined, "results", true)).toEqual({ lit: ["problem", "results", "code"], next: undefined });
  });
  it("follows each page's order", () => {
    expect(guidedState(["rules", "code"], null, false).next).toBe("rules");
    expect(guidedState(["thinking", "rules", "pseudocode", "code"], "rules", false).next).toBe("pseudocode");
  });
});
