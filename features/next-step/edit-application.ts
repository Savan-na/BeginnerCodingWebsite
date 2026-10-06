import type { EditPlan } from "../../lib/contracts/edit-plan";
import type { ApplicablePlan, ApplicationAnalysis, ApplicationContext, ApplicationFailure, ApplicationResult, AssistanceEvent, EditEditorPort, EditorSnapshot, EditorTransaction } from "../../lib/contracts/edit-application";
import { candidateSource, isPlanCurrent } from "../../lib/step-engine/plan-safe-edit";
import { isRecognitionCurrent } from "../../lib/step-engine/recognise";
import { isProposalCurrent } from "../../lib/step-engine/select-next-action";

const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const applicable = (plan: EditPlan): plan is ApplicablePlan => plan.kind === "candidate-edit" || plan.kind === "repair-proposal";
const sameModel = (a: EditorSnapshot, b: EditorSnapshot) => a.source === b.source && a.modelId === b.modelId && a.version === b.version;
const failure = (reason: ApplicationFailure): ApplicationResult => ({ status: "rejected", reason,
  message: reason === "acceptance-required" ? "Review and explicitly accept this repair before applying it." :
    reason === "rollback-failed" ? "The editor changed outside this transaction. Stop and inspect the current source before continuing." :
      "The edit was not accepted. Keep your source and obtain fresh analysis and planning." });

/** Orchestrates policy/evidence around an injected editor port; no Monaco or React imports. */
export function createEditApplication(editor: EditEditorPort, context: () => ApplicationContext, analysis: ApplicationAnalysis, verificationTimeoutMs = 10_000,
  onEvent?: (value: AssistanceEvent) => void) {
  let busy = false, sequence = 0;
  const history: AssistanceEvent[] = [], applied = new WeakSet<EditPlan>();
  async function bounded<T>(work: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { return await Promise.race([work, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Analysis deadline")), verificationTimeoutMs); })]); }
    finally { clearTimeout(timer); }
  }
  const reveals = new Map<string, { plan: ApplicablePlan; state: EditorSnapshot; accepted: boolean }>();
  let receipt: { id: string; plan: ApplicablePlan; before: EditorSnapshot; after: EditorSnapshot; undone: boolean } | null = null;
  const event = (kind: AssistanceEvent["kind"], stepId: string | null, referenceId: string | null, codeRevealing = false, problem = context().problem) => {
    const value: AssistanceEvent = { schemaVersion: 1, sequence: ++sequence, kind, problemId: problem.id, contentVersion: problem.version, stepId, referenceId, codeRevealing };
    history.push(value); onEvent?.(structuredClone(value));
  };
  function current(plan: EditPlan, state = editor.read()) {
    return isPlanCurrent(plan, { source: state.source, ...context(), selection: plan.selection ? state.selection : undefined });
  }
  const subscription = editor.observe((state, undoing) => {
    if (!busy && receipt && !receipt.undone && undoing && state.modelId === receipt.before.modelId && state.source === receipt.before.source) {
      receipt.undone = true; event("edit-undone", receipt.plan.stepId, receipt.id, false, { ...context().problem, id: receipt.plan.problemId, version: receipt.plan.contentVersion });
    }
  });
  return {
    dispose() { subscription.dispose(); },
    events() { return structuredClone(history); },
    request() { event("next-step-requested", null, null); },
    /** Call only at actual display. Returning internal plan/code does not invoke this boundary. */
    reveal(plan: EditPlan, display: (code: string, reason: string) => boolean) {
      if (!applicable(plan) || !current(plan)) return null;
      const copy = structuredClone(plan), state = editor.read();
      if (!display(copy.edit.text, copy.reason)) return null;
      const id = `reveal-${sequence + 1}`;
      event("code-revealed", copy.stepId, id, true); reveals.set(id, { plan: copy, state, accepted: false });
      return id;
    },
    acceptRepair(id: string) {
      const reveal = reveals.get(id);
      if (!reveal || reveal.plan.kind !== "repair-proposal" || !current(reveal.plan) || !sameModel(reveal.state, editor.read())) return false;
      if (!reveal.accepted) { reveal.accepted = true; event("repair-accepted", reveal.plan.stepId, id); }
      return true;
    },
    async apply(planInput: EditPlan, acceptedRevealId?: string): Promise<ApplicationResult> {
      if (!applicable(planInput)) return failure("not-applicable");
      const plan = structuredClone(planInput);
      if (busy || applied.has(planInput)) return failure("already-applied");
      busy = true;
      let transaction: EditorTransaction | null = null;
      let before: EditorSnapshot;
      const reject = async (reason: ApplicationFailure) => {
        if (transaction) {
          try { if (!await transaction.rollback()) return failure("rollback-failed"); }
          catch { return failure("rollback-failed"); }
        }
        return failure(reason);
      };
      try {
        before = editor.read();
        if (before.source !== plan.source) return failure("source-mismatch");
        if (!current(plan, before)) return failure("stale-plan");
        const { start, end, text } = plan.edit;
        if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end > before.source.length || typeof text !== "string" || !text) return failure("invalid-range");
        if (plan.kind === "repair-proposal" || plan.requiresAcceptance) {
          const reveal = acceptedRevealId && reveals.get(acceptedRevealId);
          if (!reveal || !reveal.accepted || !equal(reveal.plan, plan) || !sameModel(reveal.state, before)) return failure("acceptance-required");
        }
        // Re-establish Unit 4 validation, rejecting forged/altered operations and metadata.
        const validated = await bounded(analysis.prepare(before.source, context(), plan.selection ?? undefined));
        if (!sameModel(before, editor.read()) || !current(plan)) return failure("stale-plan");
        if (!equal(validated, plan)) return failure("stale-plan");
        before = editor.read(); // Preserve the actual cursor at mutation, even when not plan-material.
        const expected = candidateSource(before.source, plan.edit);
        transaction = editor.begin(before, plan.edit);
        if (!transaction) return failure("editor-application-failed");
        // Even a later rollback cannot erase code exposure that occurred in the editor.
        event("code-revealed", plan.stepId, `editor-exposure-${sequence + 1}`, true);
        if (transaction.after.source !== expected) return await reject("editor-application-failed");
        const recognition = await bounded(analysis.recognise(transaction.after.source, context()));
        const afterIds = recognition.steps.filter((s) => s.status === "completed" && s.confidence === "high").map((s) => s.stepId);
        const preserved = plan.validation.preservedStepIds, advanced = afterIds.filter((id) => !preserved.includes(id));
        if (!sameModel(transaction.after, editor.read()) || context().problem.id !== plan.problemId || context().problem.version !== plan.contentVersion ||
            !isRecognitionCurrent(recognition, expected, context().problem) || recognition.schemaVersion !== 1 || recognition.policyVersion !== plan.recognitionPolicyVersion || recognition.syntaxBlocked || recognition.steps.some((s) => s.status === "uncertain") ||
            preserved.some((id) => !afterIds.includes(id)) || advanced.length !== 1 || advanced[0] !== plan.stepId ||
            isProposalCurrent(plan.proposal, expected, context().problem, context().latestRuntime) || current(plan)) return await reject("post-edit-validation-failed");
        const id = `application-${sequence + 1}`;
        applied.add(planInput); receipt = { id, plan, before, after: transaction.after, undone: false };
        // Application itself is code exposure even without a preceding visible preview.
        event("edit-applied", plan.stepId, id, true);
        return { status: "applied", applicationId: id, before: before.source, after: expected, recognition };
      } catch { return await reject(transaction ? "post-edit-validation-failed" : "editor-application-failed"); }
      finally { transaction?.release(); busy = false; }
    },
    async undo() {
      if (busy || !receipt || receipt.undone) return failure("already-applied");
      const saved = receipt;
      busy = true;
      try {
        if (!await editor.undo(saved.after) || editor.read().source !== saved.before.source) return failure("stale-plan");
        saved.undone = true; event("edit-undone", saved.plan.stepId, saved.id, false, { ...context().problem, id: saved.plan.problemId, version: saved.plan.contentVersion });
        const recognition = await bounded(analysis.recognise(saved.before.source, context()));
        if (!isRecognitionCurrent(recognition, saved.before.source, context().problem) || editor.read().source !== saved.before.source) return failure("stale-plan");
        return { status: "undone" as const, source: saved.before.source, recognition };
      } catch { return failure("editor-application-failed"); }
      finally { busy = false; }
    },
  };
}
