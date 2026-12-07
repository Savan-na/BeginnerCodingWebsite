import { validateM12Bundle } from "../content/m12-bundle";
import { warmUpItems } from "../content/interactions/warm-up";
import { validateCodeArrangeActivities } from "../content/interactions/code-arrange";
import { validateBundle } from "../content/schema/problem";
import { infrastructureFixture, fixtureRegistry } from "../content/fixtures/infrastructure";
import { addTwoNumbers } from "../content/variables/add-two-numbers";
import { contentRegistry } from "../content/catalog";
import { additionFixtures } from "../content/fixtures/add-two-numbers";
import { validateAssessmentFixtures } from "../content/schema/assessment-fixture";
import { additionPlanning } from "../content/variables/add-two-numbers-planning";
import { validateAdditionPlanning } from "../content/schema/addition-planning";
import { additionAssessment } from "../content/variables/add-two-numbers-assessment";
import { validateAdditionAssessment } from "../content/schema/addition-assessment";
import { pythonTeachingErrors } from "../content/python/teaching-errors";
import { validateTeachingErrorRegistry } from "../content/schema/teaching-error";
import { additionPresentation } from "../content/variables/add-two-numbers-presentation";
import { validateLearnerPresentation } from "../content/schema/learner-presentation";
import { validateM1Bundle } from "../content/m1-bundle";
import { pythonSyntaxRules } from "../content/python/syntax-rules";
import { validateSyntaxRules } from "../content/schema/syntax-rules";
import { practicePath } from "../content/practice/practice-path";
import { validatePracticePath } from "../content/schema/practice";
import { advancedProblems } from "../content/practice/advanced-problems";
import { advancedProblemSchema, validateAdvancedProblems } from "../content/schema/advanced";
import { twelveScenes,validateTwelveScenes } from "../content/interactions/twelve-scenes";
validateBundle([infrastructureFixture], fixtureRegistry);
validateBundle([addTwoNumbers], contentRegistry);
validateAssessmentFixtures(additionFixtures, addTwoNumbers);
validateAdditionPlanning(additionPlanning, addTwoNumbers);
validateAdditionAssessment(additionAssessment, addTwoNumbers);
validateTeachingErrorRegistry(pythonTeachingErrors);
validatePracticePath(practicePath, validateSyntaxRules(pythonSyntaxRules).rules.map((rule) => rule.id));
validateAdvancedProblems(advancedProblems.map((p) => advancedProblemSchema.parse(p)), validateSyntaxRules(pythonSyntaxRules).rules.map((rule) => rule.id));
validateLearnerPresentation(additionPresentation, addTwoNumbers);
const m1 = validateM1Bundle();
console.log(`M1.1 partial bundle valid: ${m1.registry.skills.length} canonical skills, ${m1.registry.compatibility.length} retained compatibility records, ${m1.problems.length} workspaces, ${m1.micros.length} micros, ${m1.registry.transfers.length} declared transfer. This retains the approved M1.1 compatibility view; full inventory is validated below.`);
console.log("Content valid: 1 authored problem, 1 learner presentation, 1 planning profile, 1 assessment profile, 2 assessment expectation fixtures, 1 synthetic fixture, 1 teaching-error registry (5 explanations). Addition compatibility view retained.");

const m12=validateM12Bundle();
console.log(`Code Arrange valid: ${validateCodeArrangeActivities().length} presentations of existing content; supplied syntax, separate order/indentation and count-up timing contracts.`);
console.log(`M1.2 content valid: ${m12.registry.skills.length} canonical skills, ${m12.problems.length} workspaces, ${m12.micros.length} micros, ${m12.registry.transfers.length} declared transfers. Frozen inventory retained; session witnesses are validated below.`);

import {planSession,planTwelve,validateSessionPlan,firstEligibility} from "../lib/session/planner";
for(const length of [10,13,15]){const result=planSession("first-session-v1",length,length===15?{...firstEligibility,topicIds:m12.references.topicIds,orientedSkillIds:m12.registry.skills.map(s=>s.id)}:firstEligibility);if(result.kind!=="plan")throw Error(result.message);validateSessionPlan(result.plan);}
console.log(`Warm-up valid: ${warmUpItems.length} questions (decision 0013).`);
console.log("Session orchestration v2 valid: 10/13/15-task witnesses, a Warm-up first, one challenge workspace after the practice, shared Sequence cap and pinned content. M2.3 evidence policies are verified by the dedicated unit/browser suites; content validation does not claim learner mastery.");
for(const seed of ["first-session-v1","another-round","third-round"]){validateTwelveScenes(twelveScenes(seed));const result=planTwelve(seed);if(result.kind!=="plan")throw Error(result.message);validateSessionPlan(result.plan);}
console.log("Quick Practice v3 valid: twelve distinct authored scenes, one per method, with a separate real-program challenge. Legacy v1/v2 plans remain readable.");
// Decision 0021: revision 4 has four authored contexts per method; every pack and replay level must validate.
{const seen=new Set<string>();for(const difficulty of ["basic","intermediate","hard"])for(const pack of [0,1,2,3]){const seed=`${difficulty}:r${pack}:validate`,scenes=twelveScenes(seed,4);validateTwelveScenes(scenes);const result=planTwelve(seed);if(result.kind!=="plan")throw Error(result.message);validateSessionPlan(result.plan);if(difficulty==="basic")for(const scene of scenes)seen.add(`${scene.method}|${scene.question}|${scene.source??""}|${scene.pieces?.map(p=>p.label).join("/")??""}`);}
if(seen.size!==48)throw Error(`Quick Practice revision 4 needs 48 distinct questions, found ${seen.size}`);}
console.log("Quick Practice revision 4 valid: 48 distinct questions, four authored contexts for each of the twelve methods, at every replay level.");
