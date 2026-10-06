import { describe, expect, it } from "vitest";
import { pythonTeachingErrors } from "../../content/python/teaching-errors";
import {
  supportedTeachingErrorTypes, validateTeachingErrorRegistry, type TeachingErrorDefinition,
} from "../../content/schema/teaching-error";

describe("authored technical teaching-error content", () => {
  it("validates all five exact error classes with independent schema/content versions", () => {
    const registry = validateTeachingErrorRegistry(pythonTeachingErrors);
    expect(registry.schemaVersion).toBe(1);
    expect(registry.contentVersion).toBe(1);
    expect(registry.id).toBe("python_foundations_teaching_errors");
    expect(registry.explanations.map((entry) => entry.exceptionType)).toEqual(supportedTeachingErrorTypes);
    expect(Object.hasOwn(registry, "policyVersion")).toBe(false);
  });

  it("round-trips as serialisable authored data without runtime functions or generated code", () => {
    const copy = JSON.parse(JSON.stringify(pythonTeachingErrors));
    expect(validateTeachingErrorRegistry(copy)).toEqual(pythonTeachingErrors);
    for (const entry of copy.explanations) {
      const fields = ["codeRevealing", "debugAvailable", "exceptionType", "explanation", "id"];
      if (entry.hintCategory !== undefined) fields.push("hintCategory");
      expect(Object.keys(entry).sort()).toEqual(fields.sort());
      expect(entry.codeRevealing).toBe(false);
    }
  });

  it("references reasoning/reference Hint categories without opening Hint or promising syntax replay", () => {
    const registry = validateTeachingErrorRegistry(pythonTeachingErrors);
    for (const entry of registry.explanations) {
      const expectedHint = entry.exceptionType === "NameError" ? "variables"
        : entry.exceptionType === "SyntaxError" || entry.exceptionType === "TypeError" ? "tools" : undefined;
      expect(entry.hintCategory).toBe(expectedHint);
      expect(entry.debugAvailable).toBe(entry.exceptionType !== "SyntaxError");
    }
  });

  it("keeps optional Hint references optional", () => {
    const registry = structuredClone(pythonTeachingErrors);
    const entries = registry.explanations.map((entry) => {
      const withoutHint: TeachingErrorDefinition = { ...entry };
      delete withoutHint.hintCategory;
      return withoutHint;
    });
    expect(validateTeachingErrorRegistry({ ...registry, explanations: entries }).explanations.every((entry) => entry.hintCategory === undefined)).toBe(true);
  });

  it("does not infer learner misconceptions or specific missing names/tokens", () => {
    const prose = pythonTeachingErrors.explanations.map((entry) => entry.explanation).join(" ");
    expect(prose).not.toMatch(/off.by.one|misconception|you forgot|you made|obviously|wrong variable|type.system misunderstanding/i);
    expect(pythonTeachingErrors.explanations.find((entry) => entry.exceptionType === "NameError")!.explanation).toContain("not currently defined");
    expect(pythonTeachingErrors.explanations.find((entry) => entry.exceptionType === "IndexError")!.explanation).toContain("outside the available range");
  });

  const mutations: Record<string, (registry: Record<string, unknown>) => void> = {
    "duplicate IDs": (registry) => { const entries = registry.explanations as Array<Record<string, unknown>>; entries[1].id = entries[0].id; },
    "duplicate exception types": (registry) => { const entries = registry.explanations as Array<Record<string, unknown>>; entries[1].exceptionType = entries[0].exceptionType; },
    "missing required class": (registry) => { (registry.explanations as unknown[]).pop(); },
    "additional class": (registry) => { (registry.explanations as unknown[]).push({ ...(registry.explanations as object[])[0] }); },
    "unsupported class": (registry) => { (registry.explanations as Array<Record<string, unknown>>)[0].exceptionType = "ValueError"; },
    "whitespace-only explanation": (registry) => { (registry.explanations as Array<Record<string, unknown>>)[0].explanation = "   "; },
    "oversized explanation": (registry) => { (registry.explanations as Array<Record<string, unknown>>)[0].explanation = "x".repeat(401); },
    "multi-paragraph explanation": (registry) => { (registry.explanations as Array<Record<string, unknown>>)[0].explanation = "Paragraph one.\nParagraph two."; },
    "code-revealing classification": (registry) => { (registry.explanations as Array<Record<string, unknown>>)[0].codeRevealing = true; },
    "syntax Debug promise": (registry) => { (registry.explanations as Array<Record<string, unknown>>)[1].debugAvailable = true; },
    "unrelated Hint category": (registry) => { (registry.explanations as Array<Record<string, unknown>>)[0].hintCategory = "structure"; },
    "unknown generated-code field": (registry) => { (registry.explanations as Array<Record<string, unknown>>)[0].solutionCode = "result = a + b"; },
    "misconception diagnosis field": (registry) => { (registry.explanations as Array<Record<string, unknown>>)[4].misconception = "off_by_one"; },
    "mixed policy/content version": (registry) => { registry.policyVersion = "teaching-errors-v1"; },
    "invalid schema version": (registry) => { registry.schemaVersion = 2; },
    "invalid content version": (registry) => { registry.contentVersion = 0; },
  };
  for (const [label, mutate] of Object.entries(mutations)) it(`rejects ${label}`, () => {
    const registry = structuredClone(pythonTeachingErrors) as unknown as Record<string, unknown>;
    mutate(registry);
    expect(() => validateTeachingErrorRegistry(registry)).toThrow();
  });
});
