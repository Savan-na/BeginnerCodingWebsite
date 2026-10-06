import type { Page } from "@playwright/test";
import type { LearnerInspectionElement } from "../../lib/contracts/learner-inspection";

/** Reads actual in-memory policy/evidence, never a simulated DOM timeline. */
export async function learningEvidence(page: Page) {
  return page.getByTestId("learner-inspection").evaluate((host) => (host as LearnerInspectionElement).readLearningEvidence());
}
export async function stepEvents(page: Page, kind?: string) {
  const events = (await learningEvidence(page)).nextSteps;
  return kind ? events.filter((event) => event.kind === kind) : events;
}
