# Unit 13 legacy presentation conflicts (reported before test edits)

The approved UX decision replaces the visible Debug label, permanently disabled Undo, rendered event/counter timelines, continuously changing pre-Run assessments, verbose feedback, and the initial unmappable replay event. The exact existing assertions/selectors below conflict with that presentation. Core policy assertions will remain: event metadata/counts and pre-Run/stale assessments will be read through a read-only local inspection port, names/readiness selectors will target the updated UI, Undo absence will replace disabled absence, and replay boundary coverage will include the retained prefix events. Phase 1 infrastructure route assertions remain unchanged. No test will be removed or skipped.

This inventory includes dependent selectors and current-Run assertions for context; compatible current-Run assertions will not be changed unnecessarily.

```text
tests/unit/teaching-error-ui.test.ts:80:    expect(html).toContain("<button>Inspect with Debug</button>"); expect(html).toContain("<button>Open relevant Hint</button>"); expect(html).toContain('data-code-revealing="false"');
tests/unit/teaching-error-ui.test.ts:99:    expect(html).toContain('<button disabled="">Inspect with Debug</button>'); expect(html).toContain('<button disabled="">Open relevant Hint</button>');
tests/unit/teaching-error-ui.test.ts:103:    expect(html).toContain("What this error means · SyntaxError"); expect(html).toContain("Open relevant Hint"); expect(html).not.toContain("Inspect with Debug");
tests/e2e\trace-replay.spec.ts:10:async function ready(page: Page) { await expect(page.getByText("Monaco ready · Python")).toBeVisible(); await expect(page.getByRole("button", { name: "Next Step", exact: true })).toBeEnabled(); }
tests/e2e\trace-replay.spec.ts:33:  expect(events.filter((e) => e.event === "line").map((e) => e.line)).toEqual([1, 2, 3, 4]); await expect(page.getByRole("button", { name: "Previous", exact: true })).toBeDisabled();
tests/e2e\trace-replay.spec.ts:55:  const code = "x=5\ny=10\n"; await debug(page, code); await page.getByRole("button", { name: "Next Step", exact: true }).press("Enter"); await expect(page.getByRole("button", { name: "Next Step", exact: true })).toBeEnabled(); await expect(panel(page)).toHaveAttribute("data-state", "stale"); await page.getByRole("button", { name: "Undo Next Step", exact: true }).press("Enter"); await expect.poll(() => source(page)).toBe(code); await expect(panel(page)).toHaveAttribute("data-state", "stale"); expect(await highlights(page)).toEqual([]);
tests/e2e\trace-replay.spec.ts:58:  await debug(page); await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "unavailable"); await expect(page.getByTestId("concept-result")).toHaveAttribute("data-status", "pass"); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "0");
tests/e2e\trace-replay.spec.ts:59:  await page.getByRole("button", { name: "Run", exact: true }).press("Enter"); await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "pass"); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent"); await expect(panel(page)).toHaveAttribute("data-state", "idle");
tests/e2e\trace-replay.spec.ts:60:  await page.getByRole("button", { name: "Debug", exact: true }).press("Enter"); await expect(panel(page)).toHaveAttribute("data-state", "ready"); await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "unavailable"); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "0"); await page.getByRole("button", { name: "Run", exact: true }).press("Enter"); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent"); expect(await source(page)).toBe(canonical);
tests/e2e\teaching-errors.spec.ts:14:  await expect(page.getByText("Monaco ready · Python")).toBeVisible();
tests/e2e\teaching-errors.spec.ts:71:  await expect(page.getByRole("button", { name: "Inspect with Debug", exact: true })).toHaveCount(0);
tests/e2e\teaching-errors.spec.ts:127:  await expect(page.getByTestId("next-step-evidence").locator("li")).toHaveCount(0);
tests/e2e\teaching-errors.spec.ts:128:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "0");
tests/e2e\teaching-errors.spec.ts:130:  await expect(page.getByRole("button", { name: "Inspect with Debug", exact: true })).toHaveCount(entry.type === "SyntaxError" ? 0 : 1);
tests/e2e\teaching-errors.spec.ts:164:  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "stale");
tests/e2e\teaching-errors.spec.ts:175:  await page.getByRole("button", { name: "Undo Next Step", exact: true }).press("Enter");
tests/e2e\teaching-errors.spec.ts:177:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "1");
tests/e2e\teaching-errors.spec.ts:184:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
tests/e2e\teaching-errors.spec.ts:185:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "0");
tests/e2e\teaching-errors.spec.ts:200:  const findings = [await page.getByTestId("functional-result").innerText(), await page.getByTestId("concept-result").innerText()];
tests/e2e\teaching-errors.spec.ts:206:  const row = page.getByTestId("hint-evidence").locator("li"); await expect(row).toHaveCount(1);
tests/e2e\teaching-errors.spec.ts:208:  expect([await page.getByTestId("functional-result").innerText(), await page.getByTestId("concept-result").innerText()]).toEqual(findings);
tests/e2e\teaching-errors.spec.ts:209:  expect(await source(page)).toBe(nameFailure); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "0");
tests/e2e\teaching-errors.spec.ts:210:  await run(page, canonical, "finished"); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
tests/e2e\teaching-errors.spec.ts:213:test("Inspect with Debug is explicit, uses one existing real trace run, and cannot become normal-Run teaching authority", async ({ page }) => {
tests/e2e\teaching-errors.spec.ts:216:  await page.getByRole("button", { name: "Inspect with Debug", exact: true }).press("Enter");
tests/e2e\teaching-errors.spec.ts:222:  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "unavailable");
tests/e2e\teaching-errors.spec.ts:223:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "0");
tests/e2e\teaching-errors.spec.ts:229:  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "fail"); await expect(page.getByTestId("concept-result")).toHaveAttribute("data-status", "pass");
tests/e2e\teaching-errors.spec.ts:230:  const findings = [await page.getByTestId("functional-result").innerText(), await page.getByTestId("concept-result").innerText(), await page.getByTestId("attempt-result").innerText()];
tests/e2e\teaching-errors.spec.ts:232:  expect([await page.getByTestId("functional-result").innerText(), await page.getByTestId("concept-result").innerText(), await page.getByTestId("attempt-result").innerText()]).toEqual(findings);
tests/e2e\teaching-errors.spec.ts:244:  await expect(page.getByTestId("python-error")).toHaveCount(0); await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "not-run");
tests/e2e\teaching-errors.spec.ts:258:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "0");
tests/e2e\teaching-errors.spec.ts:268:  await expect(second.getByTestId("python-error")).toHaveCount(0); await expect(second.getByTestId("functional-result")).toHaveAttribute("data-status", "not-run"); await second.close();
tests/e2e\teaching-errors.spec.ts:276:  await page.keyboard.press("Tab"); await expect(page.getByRole("button", { name: "Inspect with Debug", exact: true })).toBeFocused();
tests/e2e\semantic-recognition.spec.ts:18:  await expect(page.getByText("Monaco ready · Python")).toBeVisible();
tests/e2e\next-action.spec.ts:4:test.beforeEach(async ({ page }) => { await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Monaco ready · Python")).toBeVisible(); });
tests/e2e\local-lifecycle.spec.ts:8:async function ready(page: Page) { await expect(page.getByText("Monaco ready · Python")).toBeVisible(); await expect(page.getByRole("button", { name: "Next Step", exact: true })).toBeEnabled(); }
tests/e2e\local-lifecycle.spec.ts:37:  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "not-run"); await expect(page.getByRole("button", { name: "Undo Next Step" })).toBeDisabled();
tests/e2e\local-lifecycle.spec.ts:42:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "supported"); const old = await record(page);
tests/e2e\local-lifecycle.spec.ts:43:  await startNew(page); await ready(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "0"); expect(await source(page)).toBe("");
tests/e2e\local-lifecycle.spec.ts:44:  await fixture(page, canonical); await expect(page.getByTestId("concept-result")).toHaveAttribute("data-status", "pass"); await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "not-run");
tests/e2e\local-lifecycle.spec.ts:45:  await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent"); const data = await download(page);
tests/e2e\local-lifecycle.spec.ts:47:  const newId = await identity(page); await page.reload(); await ready(page); expect(await identity(page)).toBe(newId); await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "not-run");
tests/e2e\local-lifecycle.spec.ts:51:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "guided-independent"); await startNew(page); await ready(page); await next(page); await saved(page); const current = await record(page);
tests/e2e\local-lifecycle.spec.ts:58:  await startNew(page); await ready(page); expect(await source(page)).toBe(""); await expect(page.getByRole("button", { name: "Accept repair", exact: true })).toHaveCount(0); await expect(page.getByRole("button", { name: "Undo Next Step" })).toBeDisabled();
tests/e2e\local-lifecycle.spec.ts:66:  expect((await record(page)).nextSteps).toEqual(old.nextSteps); expect((await record(page)).hints).toEqual(old.hints); await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "stale");
tests/e2e\local-lifecycle.spec.ts:67:  await fixture(page, canonical); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "supported");
tests/e2e\local-lifecycle.spec.ts:69:  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "not-run"); const data = await download(page); expect(data.metadata[0].resets[0].record.source).toBe(exact); expect(data.metadata[0].resets[0].finding!.completionKind).toBe("supported");
tests/e2e\local-lifecycle.spec.ts:79:  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "stale"); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "1");
tests/e2e\local-lifecycle.spec.ts:94:  await page.reload(); await ready(page); expect(await identity(page)).toBe(fresh.attemptId); expect(await source(page)).toBe(""); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "0"); await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "not-run");
tests/e2e\local-lifecycle.spec.ts:117:  await expect(second.getByTestId("functional-result")).toHaveAttribute("data-status", "not-run"); await expect(second.getByTestId("concept-result")).toHaveAttribute("data-status", "pass"); await expect(second.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "0"); await expect(second.getByRole("button", { name: "Undo Next Step" })).toBeDisabled();
tests/e2e\local-lifecycle.spec.ts:118:  await run(second); await expect(second.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent"); await second.close();
tests/e2e\local-lifecycle.spec.ts:123:  await fixture(second, canonical); await run(second); await expect(second.getByTestId("attempt-result")).toHaveAttribute("data-status", "guided-independent"); expect(await record(page)).toEqual(stored); await expect(status(second)).toContainText("not saved locally"); await second.close();
tests/e2e\local-lifecycle.spec.ts:144:  const data = await download(page); expect(data.omittedUnsupportedRecords).toBe(1); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
tests/e2e\local-lifecycle.spec.ts:148:  await page.getByRole("button", { name: "Hint", exact: true }).press("Enter"); await page.getByRole("button", { name: "Variables needed", exact: true }).press("Enter"); await next(page); await fixture(page, canonical); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "guided-independent"); const oldId = await identity(page);
tests/e2e\local-attempt.spec.ts:8:  await expect(page.getByText("Monaco ready · Python")).toBeVisible();
tests/e2e\local-attempt.spec.ts:57:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
tests/e2e\local-attempt.spec.ts:61:  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "not-run");
tests/e2e\local-attempt.spec.ts:62:  await expect(page.getByTestId("concept-result")).not.toHaveAttribute("data-status", "pass");
tests/e2e\local-attempt.spec.ts:63:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "incomplete");
tests/e2e\local-attempt.spec.ts:65:  await expect(page.getByTestId("concept-result")).toHaveAttribute("data-status", "pass");
tests/e2e\local-attempt.spec.ts:66:  await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
tests/e2e\local-attempt.spec.ts:72:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "1");
tests/e2e\local-attempt.spec.ts:74:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "guided-independent");
tests/e2e\local-attempt.spec.ts:83:  await fixture(page, canonical); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "supported");
tests/e2e\local-attempt.spec.ts:84:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "2");
tests/e2e\local-attempt.spec.ts:91:  await page.getByRole("button", { name: "Hint", exact: true }).press("Enter"); await expect(page.getByTestId("hint-evidence").locator("li")).toHaveCount(5);
tests/e2e\local-attempt.spec.ts:92:  await fixture(page, canonical); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
tests/e2e\local-attempt.spec.ts:96:  await expect(page.getByTestId("repair-code")).toBeVisible(); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "1"); await saved(page);
tests/e2e\local-attempt.spec.ts:99:  await expect(page.getByTestId("repair-proposal")).toHaveCount(0); await expect(page.getByRole("button", { name: "Undo Next Step" })).toBeDisabled();
tests/e2e\local-attempt.spec.ts:100:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "1");
tests/e2e\local-attempt.spec.ts:102:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "2");
tests/e2e\local-attempt.spec.ts:107:  await fixture(page, "x=5\ny=10\nanswer=x+y\n"); await next(page); await page.getByRole("button", { name: "Undo Next Step" }).press("Enter"); await saved(page);
tests/e2e\local-attempt.spec.ts:109:  expect((await record(page))!.nextSteps).toEqual(history); await expect(page.getByRole("button", { name: "Undo Next Step" })).toBeDisabled();
tests/e2e\local-attempt.spec.ts:112:  await fixture(page, canonical); await run(page); await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "supported");
tests/e2e\local-attempt.spec.ts:118:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-revealing-requests", "1");
tests/e2e\local-attempt.spec.ts:127:  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "not-run");
tests/e2e\local-attempt.spec.ts:146:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "guided-independent"); await expect(status(page)).toContainText("keep learning in memory");
tests/e2e\local-attempt.spec.ts:158:  await expect(page.getByTestId("attempt-result")).toHaveAttribute("data-status", "independent");
tests/e2e\edit-planner.spec.ts:4:test.beforeEach(async ({ page }) => { await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Monaco ready · Python")).toBeVisible(); });
tests/e2e\learner-next-step.spec.ts:18:const events = (page: Page, kind: string) => page.getByTestId("next-step-evidence").locator(`[data-event="${kind}"]`);
tests/e2e\learner-next-step.spec.ts:20:  await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Monaco ready · Python")).toBeVisible(); await expect(next(page)).toBeEnabled();
tests/e2e\learner-next-step.spec.ts:39:  await keyboardNext(page); expect(await source(page)).toBe(snapshots[4]); await expect(page.getByTestId("next-step-status")).toContainText("No further structural step");
tests/e2e\learner-next-step.spec.ts:40:  await expect(page.getByTestId("next-step-status")).toHaveAttribute("aria-live", "polite");
tests/e2e\learner-next-step.spec.ts:41:  await page.getByText("Next Step help used in this visit", { exact: true }).click();
tests/e2e\learner-next-step.spec.ts:42:  await expect(page.getByTestId("next-step-counts")).toContainText("Applied actions: 4 · Requests revealing code: 4");
tests/e2e\learner-next-step.spec.ts:57:    await page.getByRole("button", { name: "Undo Next Step" }).press("Enter"); await expect.poll(() => source(page)).toBe(before);
tests/e2e\learner-next-step.spec.ts:63:  await page.getByRole("button", { name: "Undo Next Step" }).focus(); await page.keyboard.press("Enter"); await expect.poll(() => source(page)).toBe("x=5\ny=10\n");
tests/e2e\learner-next-step.spec.ts:70:  await page.getByText("Next Step help used in this visit", { exact: true }).click();
tests/e2e\learner-next-step.spec.ts:71:  await expect(page.getByTestId("next-step-counts")).toContainText("Applied actions: 3 · Requests revealing code: 3");
tests/e2e\learner-next-step.spec.ts:82:    await expect(page.getByRole("button", { name: "Undo Next Step" })).toBeEnabled(); await page.getByRole("button", { name: "Undo Next Step" }).press("Enter");
tests/e2e\learner-next-step.spec.ts:97:  await page.getByRole("button", { name: "Undo Next Step" }).press("Enter"); await expect.poll(() => source(page)).toBe(unfinished);
tests/e2e\learner-next-step.spec.ts:98:  await page.getByText("Next Step help used in this visit", { exact: true }).click(); await expect(page.getByTestId("next-step-counts")).toContainText("Applied actions: 1 · Requests revealing code: 2");
tests/e2e\learner-next-step.spec.ts:104:  await expect(page.getByRole("button", { name: "Accept repair" })).toBeDisabled(); await expect(page.getByTestId("next-step-status")).toContainText("Your code changed"); expect(await source(page)).toBe(changed);
tests/e2e\learner-next-step.spec.ts:108:    await expect(page.getByTestId("next-step-status")).toContainText("cannot be chosen safely"); await expect(page.getByTestId("hint-content")).toBeVisible();
tests/e2e\learner-next-step.spec.ts:122:  await expect(events(page, "application_rejected")).toHaveCount(1); await expect(page.getByTestId("next-step-status")).toContainText("changed");
tests/e2e\learner-next-step.spec.ts:133:  await keyboardNext(page); await expect(page.getByTestId("next-step-status")).toContainText("No further structural step");
tests/e2e\infrastructure.spec.ts:34:  await expect(page.getByText("Monaco ready · Python")).toBeVisible();
tests/e2e\infrastructure.spec.ts:168:  await expect(page.getByText("Monaco ready · Python")).toBeVisible();
tests/e2e\edit-application.spec.ts:27:test.beforeEach(async ({ page }) => { await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Monaco ready · Python")).toBeVisible(); });
tests/e2e\attempt-classification.spec.ts:6:const attempt = (page: Page) => page.getByTestId("attempt-result");
tests/e2e\attempt-classification.spec.ts:32:  await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Monaco ready · Python")).toBeVisible();
tests/e2e\attempt-classification.spec.ts:61:  await expect(page.getByTestId("next-step-evidence").locator('[data-event="next_step_applied"]')).toHaveCount(4);
tests/e2e\attempt-classification.spec.ts:62:  await expect(page.getByTestId("next-step-evidence").locator('[data-event="code_revealed"]')).toHaveCount(4);
tests/e2e\attempt-classification.spec.ts:68:    await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "pass");
tests/e2e\attempt-classification.spec.ts:69:    await expect(page.getByTestId("concept-result")).toHaveAttribute("data-status", "fail"); expect(await source(page)).toBe(code);
tests/e2e\attempt-classification.spec.ts:74:  await fixture(page, stored); await next(page); await page.getByRole("button", { name: "Undo Next Step" }).press("Enter");
tests/e2e\attempt-classification.spec.ts:76:  await expect(page.getByTestId("next-step-evidence").locator('[data-event="next_step_undone"]')).toHaveCount(1);
tests/e2e\attempt-classification.spec.ts:83:  await expect(page.getByTestId("hint-evidence").locator("li")).toHaveCount(5);
tests/e2e\attempt-classification.spec.ts:89:  await expect(page.getByTestId("functional-result")).toHaveAttribute("data-status", "stale");
tests/e2e\attempt-classification.spec.ts:105:  const reveals = page.getByTestId("next-step-evidence").locator('[data-event="code_revealed"]');
tests/e2e\attempt-classification.spec.ts:108:  await expect(page.getByTestId("next-step-evidence").locator('[data-event="next_step_applied"]')).toHaveCount(1);
tests/e2e\attempt-classification.spec.ts:113:  await page.getByRole("button", { name: "Undo Next Step" }).press("Enter"); await expect.poll(() => source(page)).toBe(stored);
tests/e2e\attempt-classification.spec.ts:116:  await expect(page.getByTestId("next-step-evidence").locator('[data-event="next_step_redone"]')).toHaveCount(1);
tests/e2e\attempt-classification.spec.ts:121:  await next(page); await expect(page.getByTestId("next-step-status")).toContainText("No further structural step");
tests/e2e\authored-problem.spec.ts:22:  await expect(page.getByText("Monaco ready · Python")).toBeVisible();
tests/e2e\authored-problem.spec.ts:27:  await expect(page.getByRole("heading", { name: "Problem Anatomy" })).toBeVisible();
tests/e2e\authored-problem.spec.ts:74:  await page.getByText("Help used in this visit (6)", { exact: true }).click();
tests/e2e\authored-problem.spec.ts:75:  const events = page.getByTestId("hint-evidence").locator("li");
tests/e2e\assessment.spec.ts:6:const functional = (page: Page) => page.getByTestId("functional-result");
tests/e2e\assessment.spec.ts:7:const concept = (page: Page) => page.getByTestId("concept-result");
tests/e2e\assessment.spec.ts:30:  await page.goto("/problem/add-two-numbers"); await expect(page.getByText("Monaco ready · Python")).toBeVisible();
tests/e2e\assessment.spec.ts:50:  await expect(page.getByTestId("next-step-evidence").locator('[data-event="next_step_applied"]')).toHaveCount(0);
tests/e2e\assessment.spec.ts:105:  await page.getByRole("button", { name: "Undo Next Step" }).press("Enter");
tests/e2e\assessment.spec.ts:129:  await expect(page.getByTestId("next-step-evidence").locator('[data-event="next_step_applied"]')).toHaveCount(4);
tests/e2e\assessment.spec.ts:136:  await page.reload(); await expect(page.getByText("Monaco ready · Python")).toBeVisible(); await started;
```

Additional exact dependent presentation assertions: the old first replay index (including reduced motion) becomes the first real line index; timing intervals and event-by-event movement stay unchanged. Assessment explanation disclosure changes its label/keyboard location; all reasons and focus checks remain.

tests/e2e\trace-replay.spec.ts:13:async function moveTo(page: Page, predicate: (event: ExecutionResult["trace"][number]) => boolean) { const events = (await audit(page)).at(-1)!.result!.trace, index = events.findIndex(predicate); expect(index).toBeGreaterThanOrEqual(0); const current = Number(await panel(page).getAttribute("data-index")); for (let i = current; i < index; i++) await page.getByRole("button", { name: "Next", exact: true }).press("Enter"); for (let i = current; i > index; i--) await page.getByRole("button", { name: "Previous", exact: true }).press("Enter"); await expect(panel(page)).toHaveAttribute("data-index", String(index)); }
tests/e2e\trace-replay.spec.ts:41:  await debug(page); const id = await panel(page).getAttribute("data-run-id"); await page.getByRole("button", { name: "Play", exact: true }).press("Enter"); await expect.poll(async () => Number(await panel(page).getAttribute("data-index"))).toBeGreaterThan(0);
tests/e2e\trace-replay.spec.ts:42:  const pause = page.getByRole("button", { name: "Pause", exact: true }); await page.getByRole("button", { name: "Next", exact: true }).focus(); await page.keyboard.press("Tab"); await expect(pause).toBeFocused(); await pause.press("Enter"); const index = await panel(page).getAttribute("data-index"); await page.waitForTimeout(1700); await expect(panel(page)).toHaveAttribute("data-index", index!); expect(await source(page)).toBe(canonical);
tests/e2e\trace-replay.spec.ts:93:  await page.emulateMedia({ reducedMotion: "reduce" }); await debug(page); await page.getByRole("button", { name: "Play", exact: true }).press("Enter"); await page.waitForTimeout(1700); await expect(panel(page)).toHaveAttribute("data-index", "0"); await expect.poll(() => panel(page).getAttribute("data-index"), { timeout: 5000 }).toBe("1"); await page.getByRole("button", { name: "Pause", exact: true }).press("Enter"); expect(await source(page)).toBe(canonical);
tests/e2e\authored-problem.spec.ts:74:  await page.getByText("Help used in this visit (6)", { exact: true }).click();
tests/e2e\attempt-classification.spec.ts:29:  await expect(attempt(page)).toHaveAttribute("data-status", status);
tests/e2e\attempt-classification.spec.ts:30:  await expect(attempt(page)).toHaveAttribute("data-revealing-requests", String(count));
tests/e2e\attempt-classification.spec.ts:51:  await run(page); await classification(page, "guided-independent", 1); await expect(attempt(page)).toContainText("one code-revealing help request");
tests/e2e\attempt-classification.spec.ts:56:  await expect(attempt(page)).toContainText("multiple code-revealing help requests");
tests/e2e\assessment.spec.ts:27:  await expect(functional(page)).toHaveAttribute("data-status", f);
tests/e2e\assessment.spec.ts:28:  await expect(concept(page)).toHaveAttribute("data-status", c);
tests/e2e\assessment.spec.ts:41:  await expect(page.getByText("Expected and observed output", { exact: true })).toBeFocused();
tests/e2e\assessment.spec.ts:50:  await expect(concept(page)).toContainText("printed directly"); expect(await source(page)).toBe(direct);
tests/e2e\assessment.spec.ts:66:  await expect(functional(page)).toContainText("Python reported NameError"); await expect(page.getByTestId("python-error")).toContainText("NameError");
tests/e2e\assessment.spec.ts:81:    await fixture(page, code); await run(page); await expect(functional(page)).toHaveAttribute("data-status", "fail");
tests/e2e\assessment.spec.ts:113:  const before = [await functional(page).innerText(), await concept(page).innerText()];
tests/e2e\assessment.spec.ts:118:    expect([await functional(page).innerText(), await concept(page).innerText()]).toEqual(before);
tests/e2e\assessment.spec.ts:128:  expect(await functional(page).innerText()).not.toMatch(/Independent|Supported|mastery/);
tests/e2e\assessment.spec.ts:129:  expect(await concept(page).innerText()).not.toMatch(/Independent|Supported|mastery/);
tests/e2e\assessment.spec.ts:140:  await expect(concept(page)).toContainText("printed directly"); expect(await source(page)).toBe(direct);

Runtime quiet-state conflict discovered by the complete suite: tests/e2e/teaching-errors.spec.ts:77 in absent(page): await expect(panel(page)).toHaveAttribute("data-status", "unavailable"). Four reload/new/delete/conflict-recovery tests call this helper. The quiet initial runtime does not mount a teaching-error panel. Replace DOM-only unavailable-state inspection with the exact actual teaching-session unavailable state and source correlation; retain no visible explanation, no error highlight and no raw-error restoration assertions.
