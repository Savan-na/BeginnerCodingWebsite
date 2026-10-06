import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { RawErrorReport } from "../../features/teaching-errors/raw-error-report";
import { TeachingErrorPanel } from "../../features/teaching-errors/teaching-error-panel";
import { addTwoNumbers as problem } from "../../content/variables/add-two-numbers";
import type { PythonError } from "../../lib/contracts/runtime";
import type { TeachingContext, TeachingErrorResult, TeachingRuntimeEvidence } from "../../lib/contracts/teaching-error";
import { explainTeachingError } from "../../lib/teaching-errors/explain";

const source = "a=5\nb=10\nprint(total)\n";
const raw: PythonError = { type: "NameError", message: "name 'total' is not defined", traceback: "Traceback (most recent call last):\n  File \"<student>\", line 3, in <module>\nNameError: name 'total' is not defined\n", line: 3 };
const context: TeachingContext = { snapshot: { workspaceId: "workspace-A", attemptId: "attempt-A", problemId: problem.id, contentVersion: problem.version, source, sourceRevision: 0 }, latestRunId: "run-A", runtimeEpoch: 2 };
const evidence = (error: PythonError | null = raw): TeachingRuntimeEvidence => ({ snapshot: { ...context.snapshot }, runId: "run-A", runtimeEpoch: 2, mode: "run",
  state: { status: "failed", runId: "run-A", message: "Python reported an error.", result: { status: "failed", runId: "run-A", source, mode: "run", stdout: "", stderr: "", error, trace: [], traceTruncated: false } } });
function panel(value: TeachingErrorResult | null, disabled = false) {
  return renderToStaticMarkup(createElement(TeachingErrorPanel, { value, disabled, onDebug: () => {}, onHint: () => {} }));
}
function rawReport(error: PythonError | null | undefined = raw, learner = true, stale = false) {
  return renderToStaticMarkup(createElement(RawErrorReport, { error, learner, stale }));
}
function announcement(html: string) {
  return html.match(/<p[^>]*data-testid="teaching-error-announcement"[^>]*>(.*?)<\/p>/s)?.[1] ?? "";
}

describe("raw Python error presentation", () => {
  test("learner report preserves original type, message, traceback and source line accessibly", () => {
    const html = rawReport();
    expect(html).toContain('role="region" aria-label="Python error report"');
    expect(html).toContain("<h3>NameError</h3>"); expect(html).toContain('data-testid="python-message"');
    expect(html).toContain("name &#x27;total&#x27; is not defined"); expect(html).toContain('data-testid="python-error"');
    expect(html).toContain("Traceback (most recent call last):\n  File &quot;&lt;student&gt;&quot;, line 3, in &lt;module&gt;\n");
    expect(html).not.toContain("earlier Run"); expect(html).not.toContain('role="alert"');
  });
  test("original markup-like strings are escaped as readable text rather than executable HTML", () => {
    const html = rawReport({ ...raw, type: "Name<Error>", message: "<script>alert('x')</script> & a<b", traceback: "<iframe>\n& original" });
    expect(html).toContain("Name&lt;Error&gt;"); expect(html).toContain("&lt;script&gt;alert(&#x27;x&#x27;)&lt;/script&gt; &amp; a&lt;b");
    expect(html).toContain("&lt;iframe&gt;\n&amp; original"); expect(html).not.toContain("<script>"); expect(html).not.toContain("<iframe>");
  });
  test("object-valued fields never become React children and explicitly report unavailable evidence", () => {
    const malformed = { type: { arbitrary: "type" }, message: { arbitrary: "message" }, traceback: { arbitrary: "trace" }, line: 3 } as unknown as PythonError;
    expect(() => rawReport(malformed)).not.toThrow(); const html = rawReport(malformed);
    expect(html).toContain("<h3>Python error</h3>"); expect(html).toContain("Structured error message unavailable.");
    expect(html).toContain("Structured traceback unavailable. Run again for a fresh runtime report."); expect(html).not.toContain("[object Object]");
  });
  test("one malformed field does not discard other usable original fields", () => {
    const html = rawReport({ ...raw, message: { detail: "invalid" } as unknown as string });
    expect(html).toContain("<h3>NameError</h3>"); expect(html).toContain("Structured error message unavailable."); expect(html).toContain("Traceback (most recent call last)");
  });
  test("a missing traceback preserves the original class and message with an explicit unavailable notice", () => {
    const html = rawReport({ ...raw, traceback: undefined as unknown as string });
    expect(html).toContain("<h3>NameError</h3>"); expect(html).toContain("name &#x27;total&#x27; is not defined"); expect(html).toContain("Structured traceback unavailable.");
  });
  test("missing structured fields are readable unavailable evidence rather than a render crash", () => {
    const html = rawReport({} as PythonError); expect(html).toContain("Python error"); expect(html).toContain("Structured error message unavailable."); expect(html).toContain("Structured traceback unavailable.");
  });
  test.each([null, undefined])("absent error %s renders no raw error report", (error) => {
    expect(renderToStaticMarkup(createElement(RawErrorReport, { error, learner: true, stale: false }))).toBe("");
  });
  test("infrastructure report retains the existing alert and raw traceback without learner-only message", () => {
    const html = rawReport(raw, false);
    expect(html).toContain('role="alert"'); expect(html).toContain("<h3>NameError</h3>"); expect(html).toContain('data-testid="python-error"');
    expect(html).toContain("Traceback (most recent call last)"); expect(html).not.toContain('data-testid="python-message"'); expect(html).not.toContain('aria-label="Python error report"');
  });
  test("learner stale label distinguishes the original report from current-source authority", () => {
    const html = rawReport(raw, true, true);
    expect(html).toContain("Raw report from an earlier Run; it does not describe the current code."); expect(html).toContain("NameError"); expect(html).toContain("Traceback (most recent call last)");
  });
  test("infrastructure mode does not acquire the learner stale label", () => {
    expect(rawReport(raw, false, true)).not.toContain("Raw report from an earlier Run");
  });
});

describe("teaching-error static presentation", () => {
  test("current explained result shows authored text and real location alongside native learner controls", () => {
    const value = explainTeachingError(context, problem, evidence()), html = panel(value);
    expect(html).toContain('aria-label="Teaching error explanation"'); expect(html).toContain('data-status="explained"'); expect(html).not.toContain('hidden=""');
    expect(html).toContain("What this error means · NameError"); expect(html).toContain(value.explanation!);
    expect(html).toContain("Python reported line 3 in this Run."); expect(html).toContain("print(total)");
    expect(html).toContain("<button>Inspect with Step Through</button>"); expect(html).toContain("<button>Open relevant Hint</button>"); expect(html).toContain('data-code-revealing="false"');
  });
  test("raw traceback and authored explanation coexist without replacing or duplicating raw evidence", () => {
    const value = explainTeachingError(context, problem, evidence());
    const html = renderToStaticMarkup(createElement(Fragment, null, createElement(RawErrorReport, { error: raw, learner: true, stale: false }), createElement(TeachingErrorPanel, { value, disabled: false, onDebug: () => {}, onHint: () => {} })));
    expect(html).toContain(value.explanation!); expect(html.match(/Traceback \(most recent call last\)/g)).toHaveLength(1); expect(html).toContain('data-testid="python-message"');
  });
  test("announcement is concise, polite and separate from the raw traceback", () => {
    const html = panel(explainTeachingError(context, problem, evidence())), spoken = announcement(html);
    expect(html).toContain('role="status" aria-live="polite" aria-atomic="true"'); expect(spoken).toContain("Python reported NameError"); expect(spoken.length).toBeLessThan(200);
    expect(spoken).not.toContain("Traceback"); expect(spoken).not.toContain("<student>"); expect(spoken).not.toContain(raw.message);
  });
  test("rendering or offering controls does not automatically invoke Hint or Debug", () => {
    const value = explainTeachingError(context, problem, evidence()), onDebug = vi.fn(), onHint = vi.fn();
    const before = JSON.stringify(value); renderToStaticMarkup(createElement(TeachingErrorPanel, { value, disabled: false, onDebug, onHint }));
    expect(onDebug).not.toHaveBeenCalled(); expect(onHint).not.toHaveBeenCalled(); expect(JSON.stringify(value)).toBe(before); expect(value.snapshot.source).toBe(source);
  });
  test("busy controls retain their names and native disabled state", () => {
    const html = panel(explainTeachingError(context, problem, evidence()), true);
    expect(html).toContain('<button disabled="">Inspect with Step Through</button>'); expect(html).toContain('<button disabled="">Open relevant Hint</button>');
  });
  test("SyntaxError offers only authored Hint, without promising executable Debug replay", () => {
    const value = explainTeachingError(context, problem, evidence({ ...raw, type: "SyntaxError", message: "invalid syntax", traceback: "SyntaxError: invalid syntax\n" })), html = panel(value);
    expect(html).toContain("What this error means · SyntaxError"); expect(html).toContain("Open relevant Hint"); expect(html).not.toContain("Inspect with Step Through");
  });
  test("unsupported error has a calm notice, retains technical identity and offers no fabricated actions", () => {
    const value = explainTeachingError(context, problem, evidence({ ...raw, type: "ValueError", message: "custom error", traceback: "ValueError: custom error\n" })), html = panel(value);
    expect(html).toContain('data-status="unsupported"'); expect(html).not.toContain('hidden=""'); expect(html).toContain("What this error means · ValueError");
    expect(html).toContain("does not yet have an authored teaching explanation"); expect(html).not.toContain("<button"); expect(announcement(html)).toContain("unsupported-error notice");
  });
  test("malformed normal-Run error displays explicit unavailable state rather than hiding or guessing", () => {
    const value = explainTeachingError(context, problem, evidence({ ...raw, message: { bad: "field" } as unknown as string })), html = panel(value);
    expect(value.status).toBe("unavailable"); expect(html).toContain('data-status="unavailable"'); expect(html).not.toContain('hidden=""'); expect(html).toContain("usable structured error details");
    expect(announcement(html)).toContain("teaching explanation is unavailable"); expect(html).not.toContain("<button"); expect(html).not.toContain("Python tried to use a name");
  });
  test("stale result visibly rejects current authority and removes explanation/actions", () => {
    const value = explainTeachingError({ ...context, snapshot: { ...context.snapshot, sourceRevision: 1 } }, problem, evidence()), html = panel(value);
    expect(html).toContain('data-status="stale"'); expect(html).not.toContain('hidden=""'); expect(html).toContain("This error belongs to earlier code or execution");
    expect(announcement(html)).toContain("no longer explains the current program"); expect(html).not.toContain("<button"); expect(html).not.toContain("Python tried to use a name");
  });
  test("absent runtime authority stays hidden without inventing an error announcement", () => {
    for (const value of [null, explainTeachingError(context, problem)]) {
      const html = panel(value); expect(html).toContain('hidden=""'); expect(announcement(html)).toBe(""); expect(html).not.toContain("<button");
    }
  });
  test("a Debug failure does not become a visible normal-Run teaching-error panel", () => {
    const trace = evidence(); trace.mode = "trace"; trace.state.result!.mode = "trace";
    const html = panel(explainTeachingError(context, problem, trace)); expect(html).toContain('hidden=""'); expect(announcement(html)).toBe(""); expect(html).not.toContain("<button");
  });
  test("unreliable line is described honestly without printing a guessed source line", () => {
    const value = explainTeachingError(context, problem, evidence({ ...raw, line: 999 })), html = panel(value);
    expect(html).toContain("cannot be mapped safely"); expect(html).not.toContain('data-testid="teaching-error-location"'); expect(html).not.toContain("print(total)");
  });
});
