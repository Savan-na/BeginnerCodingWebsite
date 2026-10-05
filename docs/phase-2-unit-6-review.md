# Phase 2 Unit 6 review: Minimal Learner-Facing Next Step Flow

Review date: 6 October 2026 (Australia/Brisbane).

**Unit 6 is complete for review.** Following explicit approval of the narrow legacy-test update, the five affected tests passed first, all eight Unit 6 browser tests passed separately, and the complete production-browser suite passed all 45 tests. All 211 unit tests, type checking, lint, content validation and the production build also passed. Only the five obsolete Next Step count expectations and this report changed during the amendment; production implementation was preserved. Unit 6 remains unstaged, uncommitted and unpushed. No Unit 7 work began.

Scope: one learner-facing Next Step flow for `add_two_numbers`, content version 1, at `/problem/add-two-numbers`. Authority: the [canonical root specification](../Product_Specification_v1.0.md), Sections 8.1, 8.3, 9, 10.1–10.6, 14.4–14.5, 21, 22.2/22.6 and AC-12–14; [approved V0.1 policy](decisions/0001-v01-implementation-policy.md); the explicit Unit 6 approval. No assessment engine, completion labels, Reflection Gate, sessions, persistence, authentication, loop curriculum or LLM functionality was added. This is not V0.1 release completion.

## Approved checkpoint

Approved Unit 5 was staged, committed and pushed as **`38d3797b1bf1a49434a50f250f87cc45c67b47bb`**, `feat: add guarded Monaco edit application and exact undo`. After push, local `main`, tracking `origin/main` and GitHub `refs/heads/main` matched; the working tree was clean. A transient empty GitHub response was retried successfully. Unit 6 has not been staged, committed or pushed.

The root specification, AGENTS, root implementation plan and approved V0.1 policy remain unchanged. Existing content, recogniser, selector, planner, application controller, Monaco transaction adapter, runtime, dependencies and lockfile remain unchanged. The only legacy-test changes are the five explicitly approved Next Step presence assertions documented below; every other assertion and selector is unchanged.

## 1. Files created or materially changed

Created:

- `lib/contracts/next-step-flow.ts`: flow context, history-aware editor port, state/highlight and assistance event contracts.
- `features/next-step/learner-flow.ts`: editor-independent current-request orchestration, evidence and guarded history lifecycle.
- `features/next-step/learner-editor-adapter.ts`: composition over the approved Monaco adapter, adding native undo-stack identity.
- `features/next-step/learner-browser.ts`: composition using actual browser parsing and the approved analysis/application boundaries.
- `features/next-step/next-step-panel.tsx`: accessible controls, statuses, contextual repair/Why disclosure and in-memory help history.
- `tests/unit/learner-flow.test.ts`: 25 flow tests with the real Tree-sitter Python Wasm grammar.
- `tests/e2e/learner-next-step.spec.ts`: eight learner-route production-browser tests with actual Monaco and Python execution.
- `docs/phase-2-unit-6-review.md`: this review and architectural decisions.

Modified:

- `features/code-editor/python-editor.tsx`: owned editor-ready handle and exact-source, high-confidence decorations.
- `features/code-editor/code-workspace.tsx`: current runtime envelope/epoch, busy coordination, context region and live-model Run snapshot.
- `features/problem/problem-workspace.tsx`: authored step mapping and existing Hint integration, sharing one visit/attempt ID.
- `scripts/prepare-assets.mjs`: same-origin `/vendor/analysis/learner.js` bundle.
- `app/globals.css`: three restrained assistance/overlay styles.
- `README.md`: current authorised scope, run instructions and module documentation.
- `tests/e2e/authored-problem.spec.ts:30`: exact Next Step button count changed from zero to one.
- `tests/e2e/semantic-recognition.spec.ts:28`: same single expectation update.
- `tests/e2e/next-action.spec.ts:57`: same single expectation update.
- `tests/e2e/edit-planner.spec.ts:43`: same single expectation update.
- `tests/e2e/edit-application.spec.ts:57`: same single expectation update.

Generated assets and browser reports remain ignored. No dependency was installed or changed. Exact pinned versions remain those of approved Unit 5, including Next 16.3.8, React/React DOM 19.3.0, TypeScript 5.9.3, Tailwind 4.3.3, Monaco 0.57.0, web-tree-sitter 0.27.0, Python grammar 0.25.0, Pyodide 314.0.7, Vitest 5.0.3 and Playwright 1.63.0.

## 2. Learner-facing architecture

React renders the controls and disclosures; it does not contain recognition, graph selection or edit-planning rules. `createLearnerFlow` imports neither React nor Monaco. The browser composition injects actual parsing/recognition/planning and a narrow editor port. The existing Unit 5 controller revalidates every applied operation. The worker remains the only Python execution boundary.

Next Step and Undo are beside the editor. Repair review and Why are rendered into the existing right context/runtime region through a React portal, preserving Section 8.1. No new navigation or generic site surface was introduced. The root Phase 1 preview does not gain Next Step.

## 3. Request → recognition → proposal → plan → apply

Each activation captures exact model source, model ID, content-change version, cursor/selection, pinned problem/content version and current runtime epoch. It obtains new real-parser recognition, Unit 3 selection and Unit 4 validation. It then checks freshness against live state.

Normal candidates pass through the unchanged Unit 5 application controller: fresh re-planning must agree exactly before the single Monaco operation; fresh post-edit recognition must advance the intended step only, preserve previous completed steps and establish supported valid structure. Failed verification invokes the existing scoped rollback. Afterwards the flow displays the authored reason and current recognised ranges. No future action chain is generated or cached.

## 4. One action per press

One successful request has one step ID, one operation and one explanation. Post-edit validation requires exactly that step to advance. From empty source the separate requests produce `add_step_first`, `add_step_second`, `add_step_sum`, then `add_step_output`. A fifth request is no-edit. There is no automatic continuation or queued hidden request.

## 5. Hint versus Next Step

Hint remains one separate control with all five existing authored categories and their existing classification/strength metadata. It never calls the edit boundary. Next Step is named exactly **Next Step**; revealed/applied code is code-revealing help. Fallback selects an existing authored Hint and records its reveal through the existing Hint evidence module, sharing the current attempt ID. Missing authored IDs do not produce invented Hint text.

## 6. Normal insertions

Validated semantic insertions apply directly, without a confirmation dialog. Placement, fixed values, variable-name reuse, collision handling, comments and whitespace preservation remain Unit 4 policy. Only one missing assignment or output is added. The editor is temporarily read-only during the approved bounded post-edit transaction; Run/trace controls are disabled while a Next Step transaction is busy. Stop remains available for an active runtime.

## 7. Repair acceptance and cancellation

A constrained repair displays only its affected proposed line, reason and an explicit code-disclosure note. It does not modify source. **Accept repair** and **Cancel** are real buttons. Exposure is recorded after the preview has actually mounted, not during internal planning. Acceptance rechecks source/model/version/selection/runtime identity and uses the approved reveal/consent boundary.

Changing source marks the preview stale and disables acceptance. Accepting stale cursor/runtime context is also rejected before mutation. Cancel preserves exact source and records cancellation without erasing exposure. Ambiguous `b =`, `print(` and NameError intent remain authored-help fallbacks.

## 8. Why this step?

Each successful action immediately opens a keyboard-operable disclosure labelled **Why this step?**, associated with its one semantic step ID. It uses the authored step's `why`, with the validated planning explanation as a fallback. It remains accessible until replaced by a later action; there is no forced delay. **Show related problem phrase** selects the existing authored mapping.

## 9. Mapping and highlights

The newly advanced high-confidence step connects to authored prompt phrases, logic intentions and pseudocode. Monaco ranges come only from completed/high-confidence post-edit evidence for the exact current source. Decorations are overlays; they do not create comments, slots or source text. A model change clears stale code ranges immediately. Authored selection links describe meaning, not completion badges; the shared two-input phrase does not claim both inputs are complete after the first action.

## 10. Exact undo

Undo uses the approved native Monaco undo port, not full-file replacement. A receipt records exact pre/post snapshots. A small editor-port extension adds `getAlternativeVersionId()` as native history identity: this permits earlier actions to be undone after later undo, and recognises actual undo/redo transitions without relaxing edit-plan freshness.

The current source, model ID and native history identity must match a known receipt. A manual edit blocks targeted Undo rather than crossing unrelated work. Successful Undo checks exact restoration and obtains fresh recognition of restored source. Native keyboard undo/redo also records assistance lifecycle events. Old requests are not reused; Undo followed by Next Step obtains a newly correlated plan. Exposure history is retained.

## 11. Sequential use

Each press obtains current source independently. Tests exercise all four successive actions, four successive undo operations, native undo/redo, Undo followed by a new request, and a genuine keyboard edit followed by Next Step. Changes to learner variable names or structure are analysed afresh.

## 12. Stale state, races and duplicate activation

The flow owns a synchronous busy guard and disables the accessible button while work is pending. Duplicate activation neither creates a second request nor queues future work. Planning has a 10-second outer deadline; the approved controller retains its own bounded verification.

Source/model/version, material selection, problem/content/policy versions and relevant runtime evidence are checked. An additional runtime epoch covers Run/Stop identity changes before a new execution result exists and is checked across guarded revalidation/reanalysis. Context is copied at request time, avoiding mutable-context races. Rejection uses readable status, preserves source or performs the approved rollback, and allows a fresh request. Finished/cancelled controllers release their model subscriptions.

## 13. Assistance evidence

Versioned, copied in-memory events distinguish:

- `next_step_requested`;
- `proposal_resolved` with semantic / repair / hint / none;
- `code_revealed`;
- `next_step_applied`;
- `repair_accepted` and `repair_cancelled`;
- `next_step_undone` and `next_step_redone`;
- `application_rejected`.

Events include sequence, attempt/request IDs, time, pinned problem/content version, one step ID where applicable and code-revealing status. Meaningful request/exposure snapshots and exact operations identify shown code; successful application records exact before/after source. These are not per-keystroke histories and are not sent to telemetry or a server.

Applied count is successful application events; revealed count is distinct requests with actual code exposure. Preview and subsequent application of the same repair count as one revealing request. Undo/cancel/rejection do not remove prior exposure, including an edit rolled back after verification failure. Redo retains the original request and does not create a new applied Next Step. The help disclosure uses readable labels, not internal IDs. No mastery or attempt-completion label is calculated.

## 14. Accessibility

Next Step, Undo, Accept, Cancel, Why and its mapping link are keyboard operable. Busy is conveyed by disabled controls and `aria-busy`; status uses polite, atomic live announcements. Explanation text and semantic selection states supplement the visual overlay; meaning does not depend on colour or hover. Existing Hint Escape/focus behaviour and phrase/reverse mapping keyboard tests remain intact. Verification is automated Chromium keyboard coverage, not a full assistive-technology/usability audit.

## 15. Direct-print result

For `a = 5\nb = 10\nprint(a + b)\n`, one request produces `a = 5\nb = 10\nresult = a + b\nprint(a + b)\n`. The existing print is byte-for-byte preserved. It adds only `add_step_sum`; stdout alone never bypasses the selector. Any later output-semantic gap belongs to another request, and final functional/concept results are not inferred here.

## 16. Uncertainty and authored help

Unsupported/ambiguous source and unsafe placement/provenance use existing authored help with no edit. Status explains that a code step cannot be chosen safely. Learners can continue writing or Run; valid unfamiliar Python is not overwritten or declared incorrect. Parser/application failures also give readable recovery/help rather than a stack trace as the only feedback.

## 17. Structural completion

Complete supported structure produces no edit and a calm **No further structural step is needed** status. The status explicitly distinguishes structural evidence from functional/concept correctness. It does not label the task complete, Independent or mastered.

## 18–27. Completed verification

| Check | Result |
|---|---|
| Type checking | Rerun after the assertion update; passed, exit 0 |
| Lint | Rerun after the assertion update; passed, zero warnings, exit 0 |
| Content validation | Passed: one authored problem, one planning profile, two assessment expectation fixtures, one synthetic fixture |
| Unit 6 real-grammar tests | 25 passed |
| Complete unit suite | 211 passed across eight files; includes all 186 prior tests unchanged |
| Focused affected browser tests, run first | All 5 passed, 5.2 seconds, exit 0 |
| Separate Unit 6 browser run, run second | All 8 passed, 11.7 seconds, exit 0 |
| Complete final production-browser suite | All 45 passed, 2.3 minutes, exit 0 |
| Unit 6 in that final complete run | All 8 passed, including right-context Why/repair placement |
| Unit 5 browser regressions | All 7 passed |
| Unit 4 browser regressions | All 4 passed |
| Unit 3 browser regressions | All 3 passed |
| Unit 2 browser regressions | All 5 passed |
| Unit 1 browser regressions | All 5 passed |
| Phase 1 browser regressions | All 13 passed unchanged |
| Production build | Rerun after the complete browser suite; passed, exit 0; three existing static routes retained |
| Whitespace check | Passed |

Verification sequence: the focused command selected exactly the five affected scenarios by file and test declaration line (`authored-problem.spec.ts:25`, `semantic-recognition.spec.ts:21`, `next-action.spec.ts:46`, `edit-planner.spec.ts:6`, `edit-application.spec.ts:29`); then `npx playwright test tests/e2e/learner-next-step.spec.ts --max-failures=0`; then `npx playwright test --max-failures=0`. All used Playwright's real production `next start` server on port 3100. `npm test`, `npm run typecheck`, `npm run lint` and `npm run validate:content` were rerun, followed by `npm run build` after the browser server finished. Production source did not change during this amendment. Allowing all browser failures to be reported did not skip tests or relax assertions.

The eight learner tests cover progression/Why/mapping, alternate names and Unicode/comments, direct-print preservation, manual keyboard edits, sequential UI/native undo/redo, explicit repair consent/cancel/staleness, authored uncertainty help, an actual delayed grammar-load race and execution of the four-action program producing `15` through Pyodide. The Phase 1 run passed actual Monaco editing, valid/partial parsing, worker execution, stdout/stderr, Python exceptions, infinite-loop responsiveness, Stop/new-worker recovery, stale callback rejection, initialization timeout/retry, execution/output/trace limits and fresh interpreter state.

### Approved narrow legacy-test amendment

The earlier run's five failures expected zero accessible Next Step buttons despite the authorised Unit 6 contract requiring exactly one. The product owner explicitly approved changing only these expectations on 6 October 2026:

- `tests/e2e/authored-problem.spec.ts:30`;
- `tests/e2e/semantic-recognition.spec.ts:28`;
- `tests/e2e/next-action.spec.ts:57`;
- `tests/e2e/edit-planner.spec.ts:43`;
- `tests/e2e/edit-application.spec.ts:57`.

Each changed line is exactly:

```diff
- await expect(page.getByRole("button", { name: "Next Step", exact: true })).toHaveCount(0);
+ await expect(page.getByRole("button", { name: "Next Step", exact: true })).toHaveCount(1);
```

No selector adjustment was needed. No legacy test was deleted, skipped, disabled or broadly rewritten. Every other assertion and all runtime, semantic, planner, undo, mapping, Hint, accessibility and preservation requirements remain unchanged. Reversing only the changed digit reproduced each test file's exact pre-amendment SHA-256, including line endings. An independent read-only diff audit also confirmed the narrow scope.

The prior 40-pass/5-fail result is superseded by the completed 45-pass run above. No production implementation change was needed to satisfy the updated expectations, and no test-only route, hidden control or weakened requirement was introduced.

## 28. Risks and limitations

- The existing conservative straight-line recogniser/planner subset remains. Functions, aliases, more complex expressions, ambiguous roles and unsupported layouts may fall back to Hint despite valid Python.
- Direct-print preservation can leave the old print alongside a stored result. A later request/assessment may find an output gap or duplicate output. Unit 6 does not silently delete learner output to make tests pass.
- This flow provides newly advanced-step mappings; it is not full arbitrary code/trace reverse navigation or a final Debug replay UI.
- Receipts and meaningful event snapshots live only in memory for this one workspace attempt. Reload clears them; no persistence or final attempt lifecycle/classification is implemented. Long visits retain their meaningful assistance history.
- Targeted Undo is deliberately unavailable across intervening manual edits. Normal editor undo remains available. Other programmatic writers must respect the approved read-only transaction boundary.
- Local production Chromium was verified. Deployment, other browsers, screen-reader behaviour and novice usability remain separate release checks. Existing worker responsiveness does not make Pyodide a hardened security sandbox.
- Zero LLM calls/dependencies remain; no assessment or Independent label is inferred from structural recognition or stdout.

## 29. Git working-tree state

`main` tracks `origin/main`; both remain at `38d3797b1bf1a49434a50f250f87cc45c67b47bb`. Unit 6 has eleven modified tracked files and eight new files listed in item 1. Nothing is staged. No Unit 6 commit or push occurred. The authoritative specification/instructions/planning/policy, authored content, dependencies and existing analysis/application/runtime modules are unchanged. Legacy tests differ only in the five approved button-count assertions. Final Git status, file-preservation and whitespace checks completed successfully.

## 30. Exact proposed Unit 7 — requires separate approval

**Deterministic functional and concept assessment for this same fixed-input problem.** Add pure typed assessment contracts/modules and minimal separate result feedback using a current real worker execution result plus current recognition, both correlated to exact source/problem/content versions. Functional assessment checks the authored fixed-script stdout/runtime contract; concept assessment independently checks the required stored-input-sum objective and reports uncertainty honestly. Neither modifies learner source.

Required cases: both-pass supported solution; direct-print functional-pass/concept-fail; hard-coded output; concept structure with wrong output; Python failure; unsupported/uncertain concept evidence; stale result after edit/Run; and unchanged Hint/Next Step/undo/runtime regressions. Retain existing assistance events, but defer completion labels, mastery/transfer policy, Reflection Gate, session assembly, persistence, loops and LLMs. Unit 7 has not begun. Obtain product-owner approval before a later checkpoint or implementation unit.
