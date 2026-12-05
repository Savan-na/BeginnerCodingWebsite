import { describe, expect, it } from "vitest";
import { pythonSyntaxRules } from "../../content/python/syntax-rules";
import { validateSyntaxRules } from "../../content/schema/syntax-rules";
import { reportErrorMeanings } from "../../content/report/error-meanings";
import { emptyReviewRecord, firstDifference, readReviewRecord, withMistake, withSolution, REVIEW_LIMITS, type MistakeInput } from "../../lib/report/review-record";
import { diagnose } from "../../lib/report/diagnose";
import { buildReportModel, diffLines, renderReportHtml, type ReportContent } from "../../lib/report/learning-report";
import { emptyPracticeRecord, withCompletion } from "../../lib/persistence/practice-store";
import { runOutcome, type RunFacts } from "../../lib/report/run-outcome";
import { makeLearnerExport } from "../../lib/persistence/cloud/learner-export";
import { REVIEW_KEY } from "../../lib/report/review-record";

// Learning report (decision 0009).
const rules = validateSyntaxRules(pythonSyntaxRules).rules;
const key = { problemId: "basic_run_order", version: 1, tier: "basic" as const };
const ran = (source: string) => [{ name: "main.py", source }];
const nameError = (source = "print(stars)\nstars = 8\n"): MistakeInput => ({ kind: "error", errorType: "NameError", message: "name 'stars' is not defined", line: 1, files: ran(source) });
const content: ReportContent = {
  problems: [
    { id: "basic_run_order", version: 1, tier: "basic", title: "Put the lines in order", ruleIds: ["run_order", "print"], practisedRuleId: "run_order", pseudocode: [{ text: "stars ← 8", indent: 0 }, { text: "print stars", indent: 0 }] },
    { id: "basic_store_value", version: 1, tier: "basic", title: "Store a value", ruleIds: ["store_value", "print"], practisedRuleId: "store_value", pseudocode: [{ text: "level ← 1", indent: 0 }] },
    { id: "basic_valid_name", version: 1, tier: "basic", title: "Choose a valid name", ruleIds: ["names", "store_value"], practisedRuleId: "names", pseudocode: [] },
  ],
  rules, meanings: reportErrorMeanings, totals: { basic: 34, combined: 9, advanced: 6 },
};

describe("review record", () => {
  it("counts the same mistake once, keeps the newest code, and keeps only the last few distinct mistakes", () => {
    let r = withMistake(emptyReviewRecord, key, nameError());
    r = withMistake(r, key, nameError("print(stars)\nstars = 9\n"));
    expect(r.problems[0].mistakes).toHaveLength(1);
    expect(r.problems[0].mistakes[0].count).toBe(2);
    expect(r.problems[0].mistakes[0].files[0].source).toContain("stars = 9");
    for (let i = 0; i < 5; i++) r = withMistake(r, key, { kind: "output", expected: String(i), printed: "x", files: ran("print(1)\n") });
    expect(r.problems[0].mistakes).toHaveLength(REVIEW_LIMITS.mistakesPerProblem);
  });
  it("clips long text and code, and reads damaged records as empty", () => {
    const r = withMistake(emptyReviewRecord, key, { ...nameError("x" .repeat(9000)), message: "m".repeat(900) });
    expect(r.problems[0].mistakes[0].files[0].source.length).toBeLessThanOrEqual(REVIEW_LIMITS.source);
    expect(r.problems[0].mistakes[0].message!.length).toBeLessThanOrEqual(REVIEW_LIMITS.message);
    expect(readReviewRecord({ schemaVersion: 9 })).toEqual(emptyReviewRecord);
    expect(readReviewRecord(r)).toEqual(r);
  });
  it("keeps the latest working solution, and stores no time", () => {
    const r = withSolution(withMistake(emptyReviewRecord, key, nameError()), key, ran("stars = 8\nprint(stars)\n"));
    expect(r.problems[0].solution?.[0].source).toBe("stars = 8\nprint(stars)\n");
    expect(JSON.stringify(r)).not.toMatch(/At"|time|date/i);
  });
  it("finds the first differing line of two outputs", () => {
    expect(firstDifference("1\n2\n3\n", "1\n5\n3\n")).toEqual({ expected: "2", printed: "5" });
    expect(firstDifference("1\n2\n", "1\n")).toEqual({ expected: "2", printed: "(no more lines)" });
    expect(firstDifference("8\n", "")).toEqual({ expected: "8", printed: "(nothing printed)" });
  });
});

describe("diagnosis: the cause of a mistake", () => {
  const entry = (input: MistakeInput, k = key) => withMistake(emptyReviewRecord, k, input).problems[0].mistakes[0];
  it("matches Python's exact message to a wrong form in the problem's own rules, ignoring the learner's names", () => {
    const d = diagnose(entry(nameError()), ["run_order", "print"], rules, reportErrorMeanings, "run_order");
    expect(d.ruleId).toBe("run_order");
    expect(d.wrongForm?.code).toBeTruthy();
  });
  it("uses the failed line to choose between forms that share a message, and claims nothing when still unclear", () => {
    const shared = { kind: "error" as const, errorType: "SyntaxError", message: "invalid syntax", line: 1 };
    const clear = diagnose(entry({ ...shared, files: ran("best score = 90\n") }), ["names", "store_value"], rules, reportErrorMeanings, "names");
    const names = rules.find((r) => r.id === "names")!.notPython.filter((f) => f.says === "SyntaxError: invalid syntax");
    if (names.length) expect(clear.ruleId).toBe("names");
    // No practised rule among the matches and nothing in common with the failed line: no claim.
    const unclear = diagnose(entry({ ...shared, files: ran("@@@\n") }), ["names", "store_value"], rules, reportErrorMeanings, null);
    expect(unclear.ruleId).toBeNull();
    expect(unclear.why).toBe(reportErrorMeanings.SyntaxError);
  });
  it("explains an unknown error with its type's general meaning", () => {
    const d = diagnose(entry({ kind: "error", errorType: "KeyError", message: "'x'", line: 1, files: ran("d = {}\nd['x']\n") }), ["print"], rules, reportErrorMeanings, null);
    expect(d.causeId).toBe("error:KeyError");
    expect(d.why).toBe(reportErrorMeanings.KeyError);
  });
  it("groups 'right output, idea missing' under the practised rule, with the authored reason", () => {
    const d = diagnose(entry({ kind: "idea", reason: "Store 1 under the name level.", files: ran("print(1)\n") }), ["store_value"], rules, reportErrorMeanings, "store_value");
    expect(d).toMatchObject({ ruleId: "store_value", why: "Store 1 under the name level." });
  });
  it("covers a meaning for every error type a V0.1 Python rule mentions", () => {
    const types = new Set(rules.flatMap((r) => r.notPython.map((f) => /^(\w+Error):/.exec(f.says)?.[1]).filter(Boolean)));
    for (const t of types) expect(reportErrorMeanings, t!).toHaveProperty(t!);
  });
});

describe("report", () => {
  const record = () => {
    let r = withMistake(emptyReviewRecord, key, nameError());
    r = withSolution(r, key, ran("stars = 8\nprint(stars)\n"));
    r = withMistake(r, { ...key, problemId: "basic_store_value" }, { kind: "idea", reason: "Store 1 under the name level.", files: ran("print(1)\n") });
    return r;
  };
  it("diffs my code against my working version and marks the line Python stopped at", () => {
    const d = diffLines("print(stars)\nstars = 8\n", "stars = 8\nprint(stars)\n", 1);
    expect(d.filter((l) => l.kind !== "same").map((l) => l.kind).sort()).toEqual(["added", "removed"]);
    expect(d.find((l) => l.failed)?.text).toBe("print(stars)");
  });
  it("counts done problems and mistakes, and ranks causes by count", () => {
    const m = buildReportModel(withCompletion(emptyPracticeRecord, "basic_run_order", 1), record(), content, "2026-12-05T02:00:00Z");
    expect(m.done).toEqual({ basic: 1, combined: 0, advanced: 0 });
    expect(m.mistakeCount).toBe(2);
    expect(m.causes.map((c) => c.ruleId)).toEqual(expect.arrayContaining(["run_order", "store_value"]));
    expect(m.cards[0].problem.id).toBe("basic_store_value");
    expect(m.cards[1]).toMatchObject({ solved: true });
    expect(m.solutions.map((s) => s.problem.id)).toEqual(["basic_run_order"]);
  });
  it("renders a self-contained file with no scripts or outside requests, and escapes the learner's code", () => {
    const r = withMistake(record(), key, { kind: "output", expected: "8", printed: "<script>x</script>", files: ran("print('<b>')\n") });
    const html = renderReportHtml(buildReportModel(emptyPracticeRecord, r, content, "2026-12-05T02:00:00Z"));
    expect(html).toMatch(/^<!DOCTYPE html>/);
    expect(html).not.toMatch(/<script|src=|href="http|@import|url\(/i);
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("Where my mistakes come from");
    expect(html).toContain("Python stopped here");
    expect(html).toContain("stars ← 8");
    // Counts only: no percentage reaches the learner-visible text.
    expect(html.replace(/<style>[\s\S]*?<\/style>/, "").replace(/<[^>]+>/g, "")).not.toMatch(/\d\s*%/);
  });
  it("says there is nothing to review when there are no records", () => {
    expect(renderReportHtml(buildReportModel(emptyPracticeRecord, emptyReviewRecord, content, "2026-12-05T02:00:00Z"))).toContain("Nothing to review yet");
  });
});

describe("what a run adds to the review record", () => {
  const facts = (over: Partial<RunFacts>): RunFacts => ({ files: ran("stars = 8\nprint(stars)\n"), untouched: false, error: null, expected: "8\n", printed: "8\n", functional: "pass", concept: "pass", conceptReason: "", ...over });
  it("adds nothing for the untouched starter or an undecided check", () => {
    expect(runOutcome(facts({ untouched: true, functional: "fail" }))).toBeNull();
    expect(runOutcome(facts({ concept: "other" }))).toBeNull();
    expect(runOutcome(facts({ tests: "other" }))).toBeNull();
  });
  it("takes the first unmet check: error, then output, then a test case, then the idea", () => {
    const error = runOutcome(facts({ error: { type: "NameError", message: "name 'x' is not defined", file: "main.py", line: 2 }, functional: "fail", concept: "fail" }));
    expect(error).toMatchObject({ kind: "mistake", mistake: { kind: "error", errorType: "NameError", line: 2 } });
    expect(error?.kind === "mistake" && error.mistake.file).toBeFalsy();
    expect(runOutcome(facts({ error: { type: "TypeError", message: "m", file: "cart.py", line: 3 } }))).toMatchObject({ mistake: { file: "cart.py" } });
    expect(runOutcome(facts({ functional: "fail", printed: "9\n", concept: "fail" }))).toMatchObject({ mistake: { kind: "output", expected: "8", printed: "9" } });
    expect(runOutcome(facts({ tests: { value: "[]", expected: "0\n", printed: "" }, concept: "fail" }))).toMatchObject({ mistake: { kind: "test", value: "[]", expected: "0", printed: "(nothing printed)" } });
    expect(runOutcome(facts({ concept: "fail", conceptReason: "Store 8 under stars." }))).toMatchObject({ mistake: { kind: "idea", reason: "Store 8 under stars." } });
  });
  it("stores the code as a working solution only when every check passes", () => {
    expect(runOutcome(facts({}))).toMatchObject({ kind: "solution" });
    expect(runOutcome(facts({ tests: "pass" }))).toMatchObject({ kind: "solution" });
  });
});

describe("learner export", () => {
  it("includes the review record as its own kind, and leaves out a damaged one", () => {
    const review = withMistake(emptyReviewRecord, key, nameError());
    const out = makeLearnerExport([{ key: REVIEW_KEY, value: review }], [], null, [], null, "not-configured", true, "2026-12-05T02:00:00.000Z");
    expect(out.local).toEqual([expect.objectContaining({ key: REVIEW_KEY, kind: "practice-review" })]);
    const damaged = makeLearnerExport([{ key: REVIEW_KEY, value: { schemaVersion: 9 } }], [], null, [], null, "not-configured", true, "2026-12-05T02:00:00.000Z");
    expect(damaged.local).toEqual([]);
    expect(damaged.scope.unsupportedLocalRecords).toBe(1);
  });
});
