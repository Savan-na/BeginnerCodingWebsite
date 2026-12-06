# Decision: first Quick Practice mini scene

Status: approved by the product owner on 6 December 2026.

The owner asked for a livelier Quick Practice and approved a trial of three connected short tasks with distinct visual treatments. The first-session plan already has an authored game-score sequence immediately after its assignment orientation: `micro_py_output_mapping` (drag phrases to roles), `micro_py_print_value` (predict real program output), and `micro_py_statement_order` (put supplied code lines in working order). The third action repairs the execution order through Code Arrange. It uses the existing authored content and real Python Play; it does not add a new Bug Hunt or change assessment.

The three tasks share a compact “Make a game score appear” story header and show Connect, Predict and Build as story parts. Mapping and prediction use distinct two-column layouts on wide screens; Code Arrange keeps its own card layout. On narrow screens the content stacks in reading order. Story motion is short and omitted under reduced motion.

This is presentation metadata only. The story appears only when these three versioned tasks are contiguous in a V0.1 v2 practice plan. It does not change the 10–15 task count, form cap, prerequisites, session order, answers, evidence, challenge, persistence or older v1 plans. There are no points, streaks, speed rewards or invented execution states.

Work unit: specification §§5.2, 7.1–7.4 and acceptance AC-03/AC-05; content metadata in `content/interactions/mini-scenes.ts`; pure selection in `lib/presentation/mini-scene.ts`; presentation in `features/session/mini-scene.tsx`, `features/session/session-surface.tsx` and `app/session.css`; validation and unit/browser tests cover shared context, contiguous plan selection, all three interactions, keyboard access and reduced-motion presentation. The remaining product risk is whether novice learners find the small story clearer and more engaging; that requires a learner observation.
