import type { NextStepState } from "../contracts/next-step-flow";

/** Existing outcomes only; preserves detailed safety failures verbatim. */
export function nextStepFeedback(state: NextStepState | null): string {
  if (!state) return "Preparing Next Step…";
  if (state.busy) return "Checking one step…";
  if (state.repair) return state.repair.stale ? "Your code changed. Request a fresh step." : "Review one repair. Your code is unchanged.";
  const message = state.message;
  if (message.startsWith("Next Step adds")) return "One action at a time · Hint keeps your code unchanged.";
  if (message.startsWith("One programming action added")) return "Next step added";
  if (message.startsWith("No further structural step")) return "No further structural step. Run to check.";
  if (message.startsWith("A code step cannot")) return "A step cannot be chosen safely. See Hint.";
  if (message.startsWith("Next Step undone exactly")) return "Next step undone";
  if (message.startsWith("Repair cancelled")) return "Repair cancelled. Your code is unchanged.";
  if (message.startsWith("Your code or")) return "Your code or context changed. Try again.";
  if (message.startsWith("The code or")) return "The code or context changed. Try again.";
  if (message.startsWith("A safe step")) return "Could not verify a safe step. See Hint or try again.";
  return message;
}
