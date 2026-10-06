import type { ApplicationAnalysis, ApplicablePlan, ApplicationResult } from "../../lib/contracts/edit-application";
import type { FlowContext, HistorySnapshot, LearnerEditorPort, NextStepEvent, NextStepState } from "../../lib/contracts/next-step-flow";
import type { EditPlan } from "../../lib/contracts/edit-plan";
import { isPlanCurrent } from "../../lib/step-engine/plan-safe-edit";
import { isRecognitionCurrent } from "../../lib/step-engine/recognise";
import { createEditApplication } from "./edit-application";

type Application = ReturnType<typeof createEditApplication>;
const sameHistory = (a: HistorySnapshot, b: HistorySnapshot) => a.modelId === b.modelId && a.undoVersion === b.undoVersion && a.source === b.source;
/** One current request; never caches a chain of actions or imports an editor/UI library. */
export function createLearnerFlow(editor: LearnerEditorPort, context: () => FlowContext, analysis: ApplicationAnalysis,
  attemptId: string, publish: (state: NextStepState) => void, showHint: (id: string | null) => void,
  clock: () => string = () => new Date().toISOString(), continuity?: { history: readonly NextStepEvent[]; newRequestId: () => string }) {
  let state: NextStepState = { busy: false, message: "Next Step adds one programming action. Hint helps you reason without changing code.", canUndo: false, repair: null, why: null, highlight: null };
  let sequence = 0, requestCounter = 0, disposed = false;
  const history: NextStepEvent[] = structuredClone([...(continuity?.history ?? [])]), applications = new Set<Application>();
  sequence = history.reduce((max, event) => Math.max(max, event.sequence), 0);
  const requestContexts = new Map<string, { problemId: string; contentVersion: number }>();
  const receipts: Array<{ before: HistorySnapshot; after: HistorySnapshot; requestId: string; stepId: string; undone: boolean }> = [];
  const activePlans = new WeakMap<Application, ApplicablePlan>(), forwardedReveals = new WeakMap<Application, Set<number>>();
  let pending: { app: Application; plan: ApplicablePlan; revealId: string; requestId: string; before: HistorySnapshot; epoch: number; presented: boolean } | null = null;
  const releaseApplication = (app: Application) => { app.dispose(); applications.delete(app); };
  const emit = (kind: NextStepEvent["kind"], requestId: string, stepId: string | null = null, codeRevealing = false, extra: Partial<NextStepEvent> = {}) => {
    const pinned = requestContexts.get(requestId)!; history.push({ schemaVersion: 1, sequence: ++sequence, attemptId, requestId, occurredAt: clock(), ...pinned, kind, stepId, codeRevealing, ...extra });
  };
  const currentUndo = () => [...receipts].reverse().find((entry) => !entry.undone && sameHistory(editor.read(), entry.after));
  function update(patch: Partial<NextStepState>) {
    if (disposed) return;
    state = { ...state, ...patch, canUndo: !patch.busy && !state.busy ? !!currentUndo() : false };
    if (patch.busy === false) state.canUndo = !!currentUndo();
    publish(structuredClone(state));
  }
  const bridge = (app: Application, from: number, requestId: string, plan: ApplicablePlan, afterSource?: string) => {
    for (const event of app.events().slice(from)) {
      if (event.kind === "code-revealed" && !forwardedReveals.get(app)?.has(event.sequence)) emit("code_revealed", requestId, event.stepId, true, { sourceSnapshot: plan.source, edit: { ...plan.edit } });
      if (event.kind === "repair-accepted") emit("repair_accepted", requestId, event.stepId);
      if (event.kind === "edit-applied") emit("next_step_applied", requestId, event.stepId, true, { sourceSnapshot: plan.source, resultSnapshot: afterSource });
    }
  };
  const fresh = (plan: EditPlan, before: HistorySnapshot, epoch: number) => {
    const live = editor.read(), ctx = context();
    return !disposed && live.modelId === before.modelId && live.version === before.version && ctx.runtimeEpoch === epoch &&
      isPlanCurrent(plan, { source: live.source, ...ctx, selection: plan.selection ? live.selection : undefined });
  };
  const subscription = editor.observeHistory((before, after, undo, redo) => {
    if (disposed) return;
    const entry = [...receipts].reverse().find((item) => undo ? !item.undone && sameHistory(before, item.after) && sameHistory(after, item.before) :
      redo && item.undone && sameHistory(before, item.before) && sameHistory(after, item.after));
    if (entry) {
      entry.undone = undo; emit(undo ? "next_step_undone" : "next_step_redone", entry.requestId, entry.stepId, redo);
    }
    update({ highlight: state.highlight?.source === after.source ? state.highlight : null,
      ...(pending && after.version !== pending.before.version && state.repair ? { repair: { ...state.repair, stale: true }, message: "Your code changed. Cancel this repair or request Next Step again for fresh analysis." } : {}) });
  });
  async function finish(app: Application, plan: ApplicablePlan, requestId: string, before: HistorySnapshot, revealId?: string) {
    activePlans.set(app, plan);
    const start = app.events().length;
    const result: ApplicationResult = await app.apply(plan, revealId); bridge(app, start, requestId, plan, result.status === "applied" ? result.after : undefined);
    if (disposed) return;
    if (result.status === "rejected") {
      emit("application_rejected", requestId, plan.stepId, false, { reason: result.reason });
      update({ message: result.reason === "rollback-failed" ? result.message : "The code or its context changed, or the step could not be verified. Request Next Step again to check fresh source.", repair: null }); return;
    }
    receipts.push({ before, after: editor.read(), requestId, stepId: plan.stepId, undone: false });
    const step = result.recognition.steps.find((s) => s.stepId === plan.stepId);
    update({ message: "One programming action added. You can undo it or continue writing.", repair: null,
      why: { stepId: plan.stepId, reason: context().problem.steps.find((s) => s.id === plan.stepId)?.why ?? plan.reason, requestId }, highlight: step?.status === "completed" && step.confidence === "high" ? { source: result.after, stepId: plan.stepId, ranges: step.evidence.map((e) => e.range) } : null });
  }
  async function bounded<T>(work: Promise<T>) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { return await Promise.race([work, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Analysis unavailable")), 10_000); })]); }
    finally { clearTimeout(timer); }
  }
  return {
    snapshot: () => structuredClone(state), events: () => structuredClone(history),
    counts: () => ({ applied: history.filter((e) => e.kind === "next_step_applied").length, revealed: new Set(history.filter((e) => e.codeRevealing).map((e) => e.requestId)).size }),
    dispose() { disposed = true; subscription.dispose(); applications.forEach((app) => app.dispose()); },
    async request() {
      if (state.busy || disposed) return;
      if (pending) { emit("repair_cancelled", pending.requestId, pending.plan.stepId, false, { reason: "replaced-by-new-request" }); releaseApplication(pending.app); pending = null; }
      const requestId = continuity?.newRequestId() ?? `next-${++requestCounter}`, before = editor.read(), ctx = structuredClone(context());
      if (history.some((event) => event.requestId === requestId)) { update({ message: "A new help request could not be identified safely. Keep writing or use Hint." }); return; }
      requestContexts.set(requestId, { problemId: ctx.problem.id, contentVersion: ctx.problem.version });
      emit("next_step_requested", requestId, null, false, { sourceSnapshot: before.source }); update({ busy: true, repair: null, message: "Checking your current code for one safe step…" });
      // Run/Stop can change runtime identity before there is a new ExecutionResult.
      const guardEpoch = () => { if (disposed || context().runtimeEpoch !== ctx.runtimeEpoch) throw new Error("Runtime changed"); };
      const app: Application = createEditApplication(editor, context, {
        async prepare(...args) { guardEpoch(); const result = await analysis.prepare(...args); guardEpoch(); return result; },
        async recognise(...args) { guardEpoch(); const result = await analysis.recognise(...args); guardEpoch(); return result; },
      }, undefined, (event) => {
        // Exposure must reach continuity while post-edit verification is still pending.
        const plan = activePlans.get(app);
        if (event.kind === "code-revealed" && plan && !disposed) {
          const seen = forwardedReveals.get(app) ?? new Set<number>(); seen.add(event.sequence); forwardedReveals.set(app, seen);
          emit("code_revealed", requestId, event.stepId, true, { sourceSnapshot: plan.source, edit: { ...plan.edit } }); update({});
        }
      }); applications.add(app);
      try {
        const plan = await bounded(analysis.prepare(before.source, ctx, before.selection));
        if (!fresh(plan, before, ctx.runtimeEpoch)) { emit("application_rejected", requestId, null, false, { reason: "stale-plan" }); update({ message: "Your code or its context changed. Request Next Step again to check it afresh." }); return; }
        const resolution = plan.kind === "candidate-edit" ? "semantic" : plan.kind === "repair-proposal" ? "repair" : plan.kind === "hint-fallback" ? "hint" : "none";
        emit("proposal_resolved", requestId, "stepId" in plan ? plan.stepId : null, false, { resolution });
        if (plan.kind === "hint-fallback") { showHint(plan.hintId); update({ message: "A code step cannot be chosen safely from this source. Review the authored Hint; you can keep writing or Run.", repair: null }); }
        else if (plan.kind === "no-edit") update({ message: "No further structural step is needed. Run and separate assessment are still needed to establish correctness.", repair: null });
        else if (plan.kind === "repair-proposal") {
          activePlans.set(app, plan);
          pending = { app, plan, revealId: "", requestId, before, epoch: ctx.runtimeEpoch, presented: false };
          update({ repair: { plan, requestId, revealId: "", stale: false }, message: "Review this targeted repair. Your code has not changed." });
        } else await finish(app, plan, requestId, before);
      } catch { if (!disposed) { emit("application_rejected", requestId, null, false, { reason: "analysis-unavailable" }); showHint(ctx.problem.hints.find((h) => h.category === "logic")?.id ?? null); update({ message: "A safe step could not be verified. Review the authored Hint or continue manually." }); } }
      finally { if (pending?.app !== app) releaseApplication(app); update({ busy: false }); }
    },
    /** View calls this only after the exact proposed code has actually mounted. */
    presentRepair(requestId: string) {
      if (!pending || pending.requestId !== requestId || pending.presented || disposed) return;
      pending.presented = true;
      const from = pending.app.events().length, id = pending.app.reveal(pending.plan, () => true);
      bridge(pending.app, from, requestId, pending.plan);
      if (!id) emit("code_revealed", requestId, pending.plan.stepId, true, { reason: "stale-repair-shown", sourceSnapshot: pending.plan.source, edit: { ...pending.plan.edit } });
      pending.revealId = id ?? "";
      update({ repair: { plan: pending.plan, requestId, revealId: pending.revealId, stale: !id } });
    },
    async accept() {
      if (state.busy || !pending || disposed) return;
      const repair = pending; pending = null; update({ busy: true });
      try {
        if (!fresh(repair.plan, repair.before, repair.epoch) || !repair.app.acceptRepair(repair.revealId)) {
          emit("application_rejected", repair.requestId, repair.plan.stepId, false, { reason: "stale-repair" }); update({ repair: null, message: "Your code or selection changed. Request Next Step again before accepting a repair." }); return;
        }
        // acceptance was recorded immediately before finish's application-event slice.
        emit("repair_accepted", repair.requestId, repair.plan.stepId);
        await finish(repair.app, repair.plan, repair.requestId, repair.before, repair.revealId);
      } catch { emit("application_rejected", repair.requestId, repair.plan.stepId, false, { reason: "repair-unavailable" }); update({ repair: null, message: "This repair could not be verified. Request Next Step again." }); }
      finally { releaseApplication(repair.app); update({ busy: false }); }
    },
    cancel() { if (state.busy || !pending) return; emit("repair_cancelled", pending.requestId, pending.plan.stepId); releaseApplication(pending.app); pending = null; update({ repair: null, message: "Repair cancelled. Your code is unchanged." }); },
    async undo() {
      if (state.busy || disposed) return;
      const entry = currentUndo(); if (!entry) { update({ message: "This edit cannot be undone here after another manual change. Use the editor's normal Undo if needed." }); return; }
      if (pending) { emit("repair_cancelled", pending.requestId, pending.plan.stepId, false, { reason: "undo-requested" }); releaseApplication(pending.app); pending = null; }
      update({ busy: true, repair: null });
      try {
        // The approved port performs guarded native undo. Its stable stack identity
        // also covers a redo and earlier actions after a later action was undone.
        if (!await editor.undo(entry.after) || !sameHistory(editor.read(), entry.before)) throw new Error("Undo changed");
        const ctx = structuredClone(context()), recognition = await bounded(analysis.recognise(entry.before.source, ctx));
        if (!isRecognitionCurrent(recognition, editor.read().source, context().problem)) throw new Error("Stale undo analysis");
        update({ highlight: null, why: null, message: "Next Step undone exactly. Your assistance history is retained; the next request will analyse restored source." });
      } catch { emit("application_rejected", entry.requestId, entry.stepId, false, { reason: "undo-unavailable" }); update({ message: "Undo could not be verified. Inspect your current source before continuing." }); }
      finally { update({ busy: false }); }
    },
  };
}
