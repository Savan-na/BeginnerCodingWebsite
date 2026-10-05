import type * as Monaco from "monaco-editor";
import type { ApplicationContext } from "../../lib/contracts/edit-application";
import { parsePythonStructure } from "../../lib/parser/python-parser";
import { recogniseProblem } from "../../lib/step-engine/recognise";
import { selectNextAction } from "../../lib/step-engine/select-next-action";
import { planSafeEdit } from "../../lib/step-engine/plan-safe-edit";
import { monacoEditAdapter } from "../code-editor/monaco-edit-adapter";
import { createEditApplication } from "./edit-application";
export { createEditApplication, monacoEditAdapter };

/** Testable application composition; no learner-facing Next Step control. */
export function createBrowserApplication(monaco: typeof Monaco, editor: Monaco.editor.ICodeEditor, context: () => ApplicationContext) {
  const analysis = {
    async prepare(source: string, current: ApplicationContext, selection?: import("../../lib/contracts/edit-plan").SourceSelection) {
      const recognition = recogniseProblem(await parsePythonStructure(source), current.problem);
      const proposal = selectNextAction(source, current.problem, recognition, current.latestRuntime);
      return planSafeEdit({ source, ...current, recognition, proposal, selection }, parsePythonStructure);
    },
    async recognise(source: string, current: ApplicationContext) { return recogniseProblem(await parsePythonStructure(source), current.problem); },
  };
  return { application: createEditApplication(monacoEditAdapter(monaco, editor), context, analysis), analysis };
}
