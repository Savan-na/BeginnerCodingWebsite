import type { SyntaxRule } from "../../content/schema/syntax-rules";
import type { PracticeRecord } from "../persistence/practice-store";
import { diagnose, failedLine, type Diagnosis } from "./diagnose";
import type { Mistake, ReviewRecord, ReviewTier } from "./review-record";

/**
 * The learning report (decision 0009): a short review file made on this device from the learner's
 * own records. It shows where mistakes come from, each mistake beside the learner's own fix, the
 * rules to revisit, and the learner's working solutions next to the pseudocode. It shows counts,
 * never scores, percentages, ratings or comparisons, and claims nothing about mastery.
 */
export const REPORT_POLICY = "learning-report-v1";
const MAX_CARDS = 20;

export interface ReportProblem {
  id: string;
  version: number;
  tier: ReviewTier;
  title: string;
  /** The rules the problem shows (decision 0008 §2). */
  ruleIds: readonly string[];
  /** The rule the problem practises, for "right output, idea missing". */
  practisedRuleId: string | null;
  pseudocode: readonly { text: string; indent: number }[];
}
export interface ReportContent {
  problems: readonly ReportProblem[];
  rules: readonly SyntaxRule[];
  meanings: Readonly<Record<string, string>>;
  totals: Readonly<Record<ReviewTier, number>>;
}
export interface DiffLine { kind: "same" | "removed" | "added"; text: string; failed: boolean }
export interface ReportMistake { mistake: Mistake; diagnosis: Diagnosis; file: string; diff: DiffLine[] | null; code: DiffLine[] }
export interface ReportModel {
  madeAt: string;
  done: Record<ReviewTier, number>;
  totals: Readonly<Record<ReviewTier, number>>;
  mistakeCount: number;
  causes: { id: string; label: string; count: number; ruleId: string | null }[];
  cards: { problem: ReportProblem; solved: boolean; mistakes: ReportMistake[] }[];
  rules: { rule: SyntaxRule; wrongForms: { code: string; why: string }[] }[];
  solutions: { problem: ReportProblem; files: { name: string; source: string }[] }[];
}

/** Line diff (longest common subsequence). Small inputs only: the record caps source length. */
export function diffLines(before: string, after: string, failedAt: number | null): DiffLine[] {
  const a = before.replace(/\n$/, "").split("\n").slice(0, 300), b = after.replace(/\n$/, "").split("\n").slice(0, 300);
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const out: DiffLine[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { out.push({ kind: "same", text: a[i], failed: failedAt === i + 1 }); i++; j++; }
    // On a tie the removed line comes first, so a changed line reads "- old" then "+ new".
    else if (i < a.length && (j >= b.length || table[i + 1][j] >= table[i][j + 1])) { out.push({ kind: "removed", text: a[i], failed: failedAt === i + 1 }); i++; }
    else { out.push({ kind: "added", text: b[j], failed: false }); j++; }
  }
  return out;
}

export function buildReportModel(completion: PracticeRecord, review: ReviewRecord, content: ReportContent, madeAt: string): ReportModel {
  const find = (id: string, version: number) => content.problems.find((p) => p.id === id && p.version === version);
  const done: Record<ReviewTier, number> = { basic: 0, combined: 0, advanced: 0 };
  for (const c of completion.completed) { const p = find(c.problemId, c.version); if (p && p.tier !== "combined") done[p.tier]++; }
  done.combined = review.problems.filter((r) => r.tier === "combined" && r.solution && find(r.problemId, r.version)).length;

  const newestFirst = [...review.problems].reverse();
  const cards: ReportModel["cards"] = [];
  const causes = new Map<string, { id: string; label: string; count: number; ruleId: string | null }>();
  const wrongForms = new Map<string, { code: string; why: string }[]>();
  let mistakeCount = 0;
  for (const entry of newestFirst) {
    const problem = find(entry.problemId, entry.version);
    if (!problem || entry.mistakes.length === 0) continue;
    const mistakes = [...entry.mistakes].reverse().map((mistake): ReportMistake => {
      const diagnosis = diagnose(mistake, problem.ruleIds, content.rules, content.meanings, problem.practisedRuleId);
      const file = mistake.file ?? "main.py";
      const ran = mistake.files.find((f) => f.name === file) ?? mistake.files[0];
      const fixed = entry.solution?.find((f) => f.name === ran.name);
      const at = mistake.kind === "error" && failedLine(mistake) ? mistake.line ?? null : null;
      return { mistake, diagnosis, file: ran.name, diff: fixed && fixed.source !== ran.source ? diffLines(ran.source, fixed.source, at) : null, code: diffLines(ran.source, ran.source, at) };
    });
    for (const m of mistakes) {
      mistakeCount += m.mistake.count;
      const cause = causes.get(m.diagnosis.causeId) ?? { id: m.diagnosis.causeId, label: m.diagnosis.causeLabel, count: 0, ruleId: m.diagnosis.ruleId };
      cause.count += m.mistake.count;
      causes.set(cause.id, cause);
      if (m.diagnosis.ruleId) {
        const forms = wrongForms.get(m.diagnosis.ruleId) ?? [];
        if (m.diagnosis.wrongForm && !forms.some((f) => f.code === m.diagnosis.wrongForm!.code)) forms.push(m.diagnosis.wrongForm);
        wrongForms.set(m.diagnosis.ruleId, forms);
      }
    }
    if (cards.length < MAX_CARDS) cards.push({ problem, solved: !!entry.solution, mistakes });
  }
  const rules = [...wrongForms.entries()].flatMap(([id, forms]) => { const rule = content.rules.find((r) => r.id === id); return rule ? [{ rule, wrongForms: forms }] : []; });
  const solutions = newestFirst.flatMap((entry) => { const problem = find(entry.problemId, entry.version); return problem && entry.solution ? [{ problem, files: entry.solution }] : []; }).slice(0, MAX_CARDS);
  return { madeAt, done, totals: content.totals, mistakeCount, causes: [...causes.values()].sort((x, y) => y.count - x.count), cards, rules, solutions };
}

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tierName: Record<ReviewTier, string> = { basic: "Basics", combined: "Combined", advanced: "Advanced" };
const anchor = (id: string) => id.replace(/[^a-z0-9]+/gi, "-");

function codeBlock(lines: DiffLine[], label: string) {
  return `<div class="code"><p class="code-label">${escape(label)}</p><pre>${lines.map((l) => {
    const mark = l.kind === "removed" ? "−" : l.kind === "added" ? "+" : " ";
    return `<span class="ln ${l.kind}${l.failed ? " failed" : ""}">${mark} ${escape(l.text) || " "}${l.failed ? `<b class="flag">◀ Python stopped here</b>` : ""}</span>`;
  }).join("\n")}</pre></div>`;
}
function mistakeHtml(m: ReportMistake) {
  const { mistake: x, diagnosis: d } = m;
  const head = x.kind === "error" ? `<code>${escape(`${x.errorType}: ${x.message ?? ""}`)}</code>`
    : x.kind === "idea" ? "Right output, but the practised idea is missing"
    : x.kind === "test" ? `A test case failed: <code>${escape(x.value ?? "")}</code>`
    : "The output did not match";
  const compare = x.expected !== undefined ? `<p class="compare"><span>Expected <code>${escape(x.expected)}</code></span><span>Printed <code>${escape(x.printed ?? "")}</code></span></p>` : "";
  const code = m.diff ? codeBlock(m.diff, `${m.file}: what I ran → my working version`) : codeBlock(m.code, `${m.file}: what I ran`);
  return `<li class="mistake kind-${x.kind}"><p class="what">✗ ${head}${x.count > 1 ? ` <span class="times">×${x.count}</span>` : ""}</p>
<p class="why"><strong>Why:</strong> ${escape(d.why)}${d.ruleId ? ` <a href="#rule-${anchor(d.ruleId)}">Rule: ${escape(d.causeLabel)}</a>` : ""}</p>${compare}${code}</li>`;
}

/** A self-contained HTML file: no scripts, no external requests, readable on screen and in print. */
export function renderReportHtml(model: ReportModel): string {
  const day = new Date(model.madeAt).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
  const most = Math.max(1, ...model.causes.map((c) => c.count));
  const empty = model.cards.length === 0 && model.solutions.length === 0;
  const sections = [
    `<header><h1>My Python review</h1><p class="meta">Made on ${escape(day)} from the records on this device.</p>
<ul class="done">${(["basic", "combined", "advanced"] as const).map((t) => `<li><strong>${model.done[t]}</strong> of ${model.totals[t]} ${tierName[t]} done</li>`).join("")}<li><strong>${model.mistakeCount}</strong> mistake${model.mistakeCount === 1 ? "" : "s"} recorded</li></ul></header>`,
    empty ? `<p class="empty">Nothing to review yet. Run a few problems, then make this report again.</p>` : "",
    model.causes.length ? `<section><h2><span>1</span> Where my mistakes come from</h2><p class="lead">Each bar is one cause. The longest bar is the best place to start.</p>
<ol class="causes">${model.causes.map((c) => `<li><span class="cause">${c.ruleId ? `<a href="#rule-${anchor(c.ruleId)}">${escape(c.label)}</a>` : escape(c.label)}</span><span class="bar" style="width:${Math.round((c.count / most) * 100)}%"></span><span class="n">${c.count}</span></li>`).join("")}</ol></section>` : "",
    model.cards.length ? `<section><h2><span>2</span> Mistakes and how I fixed them</h2><p class="lead"><span class="key removed">− removed</span> <span class="key added">+ added</span> in my working version.</p>
${model.cards.map((c) => `<article class="card"><h3>${escape(c.problem.title)} <span class="tier">${tierName[c.problem.tier]}</span> <span class="state ${c.solved ? "solved" : "open"}">${c.solved ? "✓ solved" : "not solved yet"}</span></h3><ol class="mistakes">${c.mistakes.map(mistakeHtml).join("")}</ol></article>`).join("\n")}</section>` : "",
    model.rules.length ? `<section><h2><span>3</span> Rules to revisit</h2>
${model.rules.map(({ rule, wrongForms }) => `<article class="rule" id="rule-${anchor(rule.id)}"><h3>${escape(rule.title)}</h3><p>${escape(rule.idea)}</p><p class="symbol">${escape(rule.symbol)}</p>
<div class="pair"><div><p class="code-label">✓ Python</p><pre>${escape(rule.python)}</pre></div>${wrongForms.map((f) => `<div><p class="code-label">✗ What tripped me</p><pre>${escape(f.code)}</pre><p class="note">${escape(f.why)}</p></div>`).join("")}</div></article>`).join("\n")}</section>` : "",
    model.solutions.length ? `<section><h2><span>4</span> My working solutions</h2><p class="lead">The steps in words, beside the code I wrote.</p>
${model.solutions.map((s) => `<article class="card solution"><h3>${escape(s.problem.title)} <span class="tier">${tierName[s.problem.tier]}</span></h3><div class="pair">${s.problem.pseudocode.length ? `<div><p class="code-label">Pseudocode</p><pre>${escape(s.problem.pseudocode.map((l) => `${"    ".repeat(l.indent)}${l.text}`).join("\n"))}</pre></div>` : ""}<div>${s.files.map((f) => `<p class="code-label">${escape(f.name)}</p><pre>${escape(f.source.replace(/\n$/, ""))}</pre>`).join("")}</div></div></article>`).join("\n")}</section>` : "",
  ];
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>My Python review · ${escape(day)}</title>
<style>${REPORT_CSS}</style></head><body><main>${sections.filter(Boolean).join("\n")}</main></body></html>
`;
}

const REPORT_CSS = `
:root { --ink:#1d2327; --ink2:#4a555c; --line:#d9e0e3; --soft:#f4f7f8; --red:#b3261e; --redbg:#fdecea; --green:#1f7a45; --greenbg:#e7f5ec; --accent:#0b6bcb; }
* { box-sizing: border-box; }
body { margin: 0; font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--ink); background: #fff; }
main { max-width: 900px; margin: 0 auto; padding: 32px 24px 64px; }
h1 { margin: 0; font-size: 1.6rem; } h2 { margin: 36px 0 6px; font-size: 1.15rem; display: flex; gap: 10px; align-items: center; }
h2 span { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--ink); color: #fff; font-size: .85rem; }
h3 { margin: 0 0 8px; font-size: 1rem; display: flex; flex-wrap: wrap; gap: 8px; align-items: baseline; }
.meta, .lead, .note { color: var(--ink2); margin: 2px 0 10px; font-size: .9rem; }
.done { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; padding: 0; margin: 14px 0 0; }
.done li { border: 1px solid var(--line); border-radius: 8px; padding: 6px 12px; background: var(--soft); }
.empty { padding: 16px; border: 1px dashed var(--line); border-radius: 8px; }
.causes { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
.causes li { display: grid; grid-template-columns: minmax(160px, 34%) 1fr 36px; align-items: center; gap: 10px; }
.cause a { color: var(--ink); } .bar { height: 14px; border-radius: 3px; background: var(--red); min-width: 4px; } .n { font-weight: 700; text-align: right; }
.card, .rule { border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; margin: 12px 0; break-inside: avoid; }
.tier { font-size: .75rem; font-weight: 600; color: var(--ink2); border: 1px solid var(--line); border-radius: 10px; padding: 0 8px; }
.state { font-size: .8rem; font-weight: 600; } .state.solved { color: var(--green); } .state.open { color: var(--red); }
.mistakes { list-style: none; padding: 0; margin: 0; display: grid; gap: 14px; }
.mistake + .mistake { border-top: 1px solid var(--line); padding-top: 12px; }
.what { margin: 0; font-weight: 600; color: var(--red); } .what code { color: var(--red); } .times { color: var(--ink2); font-weight: 400; }
.why { margin: 4px 0 8px; } .why a { margin-left: 6px; font-size: .85rem; color: var(--accent); }
.compare { display: flex; flex-wrap: wrap; gap: 16px; margin: 0 0 8px; font-size: .9rem; }
code, pre { font-family: ui-monospace, "Cascadia Mono", Consolas, monospace; font-size: .85rem; }
pre { margin: 0; padding: 8px 10px; background: var(--soft); border-radius: 6px; white-space: pre-wrap; overflow-wrap: anywhere; }
.code-label { margin: 0 0 4px; font-size: .75rem; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; color: var(--ink2); }
.ln { display: block; } .ln.removed { background: var(--redbg); color: var(--red); } .ln.added { background: var(--greenbg); color: var(--green); }
.ln.failed { outline: 2px solid var(--red); outline-offset: -1px; } .flag { margin-left: 12px; font: 600 .75rem system-ui, sans-serif; color: var(--red); }
.key { font-family: ui-monospace, Consolas, monospace; padding: 0 6px; border-radius: 4px; } .key.removed { background: var(--redbg); color: var(--red); } .key.added { background: var(--greenbg); color: var(--green); }
.symbol { font-family: ui-monospace, Consolas, monospace; color: var(--ink2); margin: 0 0 8px; }
.pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
@media print { main { padding: 0; } a { color: inherit; text-decoration: none; } h2 { break-after: avoid; } }
`;
