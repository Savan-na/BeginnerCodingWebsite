import { addTwoNumbers } from "./variables/add-two-numbers";
import { multiplicationWorkspaces } from "./variables/multiplication-workspaces";
import { foundationVariableMicros } from "./interactions/foundations-variables";
import { curriculum } from "./curriculum";
import { validateCurriculum } from "./schema/curriculum";
import { validateArithmeticPlanning, validateArithmeticAssessment } from "./schema/arithmetic-profile";
import { validateLearnerPresentation } from "./schema/learner-presentation";
export function validateM1Bundle() {
  const bundle = validateCurriculum(curriculum,[addTwoNumbers,...multiplicationWorkspaces.map((w) => w.problem)],foundationVariableMicros);
  for (const w of multiplicationWorkspaces) { validateArithmeticPlanning(w.planning,w.problem); validateArithmeticAssessment(w.assessment,w.problem); validateLearnerPresentation(w.presentation,w.problem); }
  return bundle;
}
