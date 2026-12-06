import { addTwoNumbers } from "./variables/add-two-numbers";
import { multiplicationWorkspaces } from "./variables/multiplication-workspaces";
import { collectionWorkspaces } from "./families/workspaces";
import { whileWorkspaces } from "./families/while-workspaces";
import { templateWorkspaces } from "./families/template-workspaces";
import { foundationVariableMicros } from "./interactions/foundations-variables";
import { loopMicros } from "./interactions/loops";
import { broaderTopicMicros } from "./interactions/broader-topics";
import { validateMiniScenes } from "./interactions/mini-scenes";
import { m12Curriculum } from "./m12-curriculum";
import { validateCurriculum } from "./schema/curriculum";
import { validateCollectionProfiles } from "./schema/collection-profile";
import { validateLearnerPresentation } from "./schema/learner-presentation";
import { validateBoundaryRule } from "./schema/boundary-rule";
import { boundaryRule } from "./loops/boundary-rule";
export function validateM12Bundle() {
  const bundle=validateCurriculum(m12Curriculum,[addTwoNumbers,...multiplicationWorkspaces.map((w) => w.problem),...collectionWorkspaces.map((w) => w.problem),...whileWorkspaces.map((w) => w.problem),...templateWorkspaces.map((w) => w.problem)],[...foundationVariableMicros,...loopMicros,...broaderTopicMicros]);
  validateMiniScenes(bundle.micros);
  for(const w of [...collectionWorkspaces,...whileWorkspaces,...templateWorkspaces]) { validateCollectionProfiles(w.problem,w.planning,w.assessment);validateLearnerPresentation(w.presentation,w.problem); }
  validateBoundaryRule(boundaryRule,bundle.problems,bundle.references.skillIds);
  return bundle;
}
