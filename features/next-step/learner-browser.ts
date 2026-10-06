import type * as Monaco from "monaco-editor";
import type { FlowContext, NextStepEvent, NextStepState } from "../../lib/contracts/next-step-flow";
import { createBrowserApplication } from "./application-browser";
import { learnerEditorAdapter } from "./learner-editor-adapter";
import { createLearnerFlow } from "./learner-flow";

export function createLearnerBrowser(monaco: typeof Monaco, editor: Monaco.editor.ICodeEditor, context: () => FlowContext,
  attemptId: string, publish: (state: NextStepState) => void, showHint: (id: string | null) => void, history: readonly NextStepEvent[] = []) {
  const composed = createBrowserApplication(monaco, editor, context); composed.application.dispose();
  return createLearnerFlow(learnerEditorAdapter(monaco, editor), context, composed.analysis, attemptId, publish, showHint, undefined,
    { history, newRequestId: () => crypto.randomUUID() });
}
