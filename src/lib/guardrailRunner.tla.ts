import { combineGuardrailOutcome } from "./guardrailOutcome";
import type { CombinedOutcome, GuardStatus, RewriteStatus } from "./guardrailOutcome";

let rewrite: RewriteStatus = "pending";
let guard: GuardStatus = "pending";
let outcome: CombinedOutcome = "pending";

export const finishRewrite = (result: "ok" | "abort" | "error") => {
  if (rewrite !== "pending") {
    return;
  }

  rewrite = result;
  outcome = combineGuardrailOutcome(rewrite, guard);
};

export const finishGuard = (result: "safe" | "unsafe") => {
  if (guard !== "pending") {
    return;
  }

  guard = result;

  if (result === "unsafe" && rewrite === "pending") {
    rewrite = "abort";
  }

  outcome = combineGuardrailOutcome(rewrite, guard);
};

export const outcomeMatchesCombine = () => outcome === combineGuardrailOutcome(rewrite, guard);

export const unsafeAlwaysBlocks = () => guard !== "unsafe" || outcome === "blocked";

export const allowedOnlyWhenSafeRewrite = () =>
  outcome !== "allowed" || (rewrite === "ok" && guard === "safe");

export const pendingUntilBothFinish = () =>
  outcome !== "pending" || guard === "unsafe" || rewrite === "pending" || guard === "pending";
